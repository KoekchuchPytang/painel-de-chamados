// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { criarPaginaLista } from './pagina-lista.js';
import { criarRepositorioChamadosLocalStorage } from '../services/repositorio-chamados-local-storage.js';
import { criarSessao } from '../session/sessao.js';
import { Status } from '../domain/constantes.js';
import { filtrarChamados } from '../domain/filtragem-chamados.js';
import { Ordenacao, ordenarChamados } from '../domain/ordenacao-chamados.js';
import {
  criarArmazenamentoEmMemoria,
  criarChamadoDeTeste,
} from '../testes/auxiliares.js';

// Espiões no localStorage REAL do jsdom (Storage.prototype).
// Os testes usam armazenamento em memória, então nenhum acesso deve acontecer.
const espiaoGetItem = vi.spyOn(Storage.prototype, 'getItem');
const espiaoSetItem = vi.spyOn(Storage.prototype, 'setItem');

afterEach(() => {
  espiaoGetItem.mockClear();
  espiaoSetItem.mockClear();
});

/**
 * Monta repositório e sessão reais sobre armazenamento em memória
 * e grava os títulos informados, nessa ordem.
 * @param {string[]} titulos
 */
function montarCenario(titulos = []) {
  const repositorio = criarRepositorioChamadosLocalStorage(
    criarArmazenamentoEmMemoria(),
  );
  const sessao = criarSessao(criarArmazenamentoEmMemoria());
  for (const titulo of titulos) {
    // `salvar` gera um id novo e descarta o id do chamado de teste.
    repositorio.salvar(criarChamadoDeTeste({ titulo }));
  }
  return { repositorio, sessao };
}

/** Lê o texto de todos os títulos de card, na ordem em que aparecem. */
function titulosDosCards(elemento) {
  return [...elemento.querySelectorAll('.card-titulo')].map((t) =>
    t.textContent.trim(),
  );
}

describe('criarPaginaLista', () => {
  it.each([[['A', 'B', 'C']], [['Zebra', 'Abacate']], [['Único']]])(
    'mostra um card por chamado, na ordem do repositório: %j',
    (titulos) => {
      const { repositorio, sessao } = montarCenario(titulos);
      const { elemento } = criarPaginaLista({ repositorio, sessao });

      expect(elemento.querySelectorAll('.card')).toHaveLength(titulos.length);
      expect(titulosDosCards(elemento)).toEqual(titulos);
    },
  );

  it('lê o repositório exatamente 1 vez ao criar a página', () => {
    const { repositorio, sessao } = montarCenario(['A', 'B']);
    const espiao = vi.spyOn(repositorio, 'listarTodos');

    criarPaginaLista({ repositorio, sessao });

    expect(espiao).toHaveBeenCalledTimes(1);
  });

  it('com lista vazia, mostra a mensagem e um link para #/novo, sem cards', () => {
    const { repositorio, sessao } = montarCenario([]);
    const { elemento } = criarPaginaLista({ repositorio, sessao });

    expect(elemento.querySelector('.mensagem-vazia')).not.toBeNull();
    expect(elemento.querySelectorAll('.card')).toHaveLength(0);
    expect(elemento.querySelector('a[href="#/novo"]')).not.toBeNull();
  });

  it('com chamados, não mostra a mensagem de vazio nem o link para #/novo', () => {
    const { repositorio, sessao } = montarCenario(['A']);
    const { elemento } = criarPaginaLista({ repositorio, sessao });

    expect(elemento.querySelector('.mensagem-vazia')).toBeNull();
    expect(elemento.querySelector('a[href="#/novo"]')).toBeNull();
  });

  it('com erro de leitura, mostra role="alert" sem cards nem mensagem de vazio', () => {
    const { sessao } = montarCenario([]);
    const repositorio = {
      listarTodos: vi.fn(() => {
        throw new Error('dados corrompidos');
      }),
    };
    const { elemento } = criarPaginaLista({ repositorio, sessao });

    const alerta = elemento.querySelector('[role="alert"]');
    expect(alerta).not.toBeNull();
    expect(alerta.textContent).toBe(
      'Não foi possível carregar os chamados. Tente novamente.',
    );
    expect(elemento.querySelectorAll('.card')).toHaveLength(0);
    expect(elemento.querySelector('.mensagem-vazia')).toBeNull();
    expect(elemento.querySelector('.contador')).toBeNull();
  });

  it('sem erro de leitura, não mostra role="alert"', () => {
    const { repositorio, sessao } = montarCenario(['A']);
    const { elemento } = criarPaginaLista({ repositorio, sessao });

    expect(elemento.querySelector('[role="alert"]')).toBeNull();
  });

  it.each([
    [[], '0 chamados'],
    [['A'], '1 chamado'],
    [['A', 'B', 'C'], '3 chamados'],
  ])(
    'o contador acompanha o número de cards: %j -> "%s"',
    (titulos, textoEsperado) => {
      const { repositorio, sessao } = montarCenario(titulos);
      const { elemento } = criarPaginaLista({ repositorio, sessao });

      const contador = elemento.querySelector('.contador');
      expect(contador.textContent).toBe(textoEsperado);
      expect(contador.textContent.startsWith(String(titulos.length))).toBe(
        true,
      );
      expect(elemento.querySelectorAll('.card')).toHaveLength(titulos.length);
    },
  );

  it('trocar de usuário não relê o repositório nem muda os cards', () => {
    const { repositorio, sessao } = montarCenario(['A', 'B']);
    const espiao = vi.spyOn(repositorio, 'listarTodos');
    const { elemento } = criarPaginaLista({ repositorio, sessao });

    sessao.selecionarUsuario('Carlos');

    expect(espiao).toHaveBeenCalledTimes(1);
    expect(titulosDosCards(elemento)).toEqual(['A', 'B']);
  });

  it('não acessa o localStorage real (0 chamadas a getItem e setItem)', () => {
    const { repositorio, sessao } = montarCenario(['A']);
    criarPaginaLista({ repositorio, sessao });
    sessao.selecionarUsuario('Diego');

    expect(espiaoGetItem).not.toHaveBeenCalled();
    expect(espiaoSetItem).not.toHaveBeenCalled();
  });

  it('destruir pode ser chamado sem lançar erro', () => {
    const { repositorio, sessao } = montarCenario(['A']);
    const pagina = criarPaginaLista({ repositorio, sessao });

    expect(() => pagina.destruir()).not.toThrow();
  });
});

// ---------------------------------------------------------------------------
// Property 12: a lista exibida corresponde ao estado e é lida uma vez
// ---------------------------------------------------------------------------

// Seis chamados fixos, com status, categoria, prioridade e datas variados.
// Ordem padrão esperada (prioridade desc, depois mais antigo primeiro):
// Erro no sistema, Wi-Fi caiu, VPN lenta, Teclado quebrado, Instalar editor, Impressora travada.
const CHAMADOS_FIXOS = [
  {
    titulo: 'Impressora travada',
    descricao: 'Detalhe um',
    status: Status.ABERTO,
    categoria: 'Hardware',
    prioridade: 'Baixa',
    dataCriacao: new Date('2025-01-01T10:00:00Z'),
  },
  {
    titulo: 'Wi-Fi caiu',
    descricao: 'Detalhe dois',
    status: Status.EM_ANDAMENTO,
    categoria: 'Rede',
    prioridade: 'Alta',
    dataCriacao: new Date('2025-01-02T10:00:00Z'),
  },
  {
    titulo: 'VPN lenta',
    descricao: 'Detalhe três',
    status: Status.ABERTO,
    categoria: 'Rede',
    prioridade: 'Alta',
    dataCriacao: new Date('2025-01-03T10:00:00Z'),
  },
  {
    titulo: 'Erro no sistema',
    descricao: 'Detalhe quatro',
    status: Status.RESOLVIDO,
    categoria: 'Software',
    prioridade: 'Crítica',
    dataCriacao: new Date('2025-01-04T10:00:00Z'),
  },
  {
    titulo: 'Teclado quebrado',
    descricao: 'Detalhe cinco',
    status: Status.FECHADO,
    categoria: 'Hardware',
    prioridade: 'Média',
    dataCriacao: new Date('2025-01-05T10:00:00Z'),
  },
  {
    titulo: 'Instalar editor',
    descricao: 'Detalhe seis',
    status: Status.ABERTO,
    categoria: 'Software',
    prioridade: 'Média',
    dataCriacao: new Date('2025-01-06T10:00:00Z'),
  },
];

const ORDEM_PADRAO = [
  'Erro no sistema',
  'Wi-Fi caiu',
  'VPN lenta',
  'Teclado quebrado',
  'Instalar editor',
  'Impressora travada',
];

/** Grava os chamados fixos num repositório real (armazenamento em memória). */
function montarCenarioCompleto() {
  const repositorio = criarRepositorioChamadosLocalStorage(
    criarArmazenamentoEmMemoria(),
  );
  const sessao = criarSessao(criarArmazenamentoEmMemoria());
  for (const dados of CHAMADOS_FIXOS) {
    repositorio.salvar(criarChamadoDeTeste(dados));
  }
  return { repositorio, sessao };
}

/**
 * Mexe num controle real da barra e dispara o evento que o navegador dispararia:
 * `input` no campo de busca, `change` nos selects.
 * @param {HTMLElement} elemento raiz da página
 * @param {string} seletor id do controle (ex.: '#filtro-status')
 * @param {string} valor
 */
function mexerNoControle(elemento, seletor, valor) {
  const controle = /** @type {HTMLInputElement | HTMLSelectElement} */ (
    elemento.querySelector(seletor)
  );
  controle.value = valor;
  const tipoDoEvento = seletor === '#campo-busca' ? 'input' : 'change';
  controle.dispatchEvent(new Event(tipoDoEvento, { bubbles: true }));
}

const STATUS = '#filtro-status';
const CATEGORIA = '#filtro-categoria';
const BUSCA = '#campo-busca';
const ORDENACAO = '#ordenacao';

describe('criarPaginaLista - Property 12 (roteiros de interação)', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  // Cada roteiro: passos (controle, valor), estado final dos filtros e os
  // títulos esperados (escritos à mão, para falhar se filtrar/ordenar sumir).
  it.each([
    {
      nome: 'mudar status',
      passos: [[STATUS, 'Aberto']],
      filtros: { status: 'Aberto', categoria: '', prioridade: '' },
      termo: '',
      ordenacao: Ordenacao.MAIS_ANTIGO_PRIMEIRO,
      esperado: ['VPN lenta', 'Instalar editor', 'Impressora travada'],
    },
    {
      nome: 'mudar categoria',
      passos: [[CATEGORIA, 'Rede']],
      filtros: { status: '', categoria: 'Rede', prioridade: '' },
      termo: '',
      ordenacao: Ordenacao.MAIS_ANTIGO_PRIMEIRO,
      esperado: ['Wi-Fi caiu', 'VPN lenta'],
    },
    {
      nome: 'digitar um termo (sem diferenciar caixa e acento)',
      passos: [[BUSCA, 'DETALHE TRÊS']],
      filtros: { status: '', categoria: '', prioridade: '' },
      termo: 'DETALHE TRÊS',
      ordenacao: Ordenacao.MAIS_ANTIGO_PRIMEIRO,
      esperado: ['VPN lenta'],
    },
    {
      nome: 'mudar a ordenação',
      passos: [[ORDENACAO, Ordenacao.MAIS_RECENTE_PRIMEIRO]],
      filtros: { status: '', categoria: '', prioridade: '' },
      termo: '',
      ordenacao: Ordenacao.MAIS_RECENTE_PRIMEIRO,
      esperado: [
        'Erro no sistema',
        'VPN lenta',
        'Wi-Fi caiu',
        'Instalar editor',
        'Teclado quebrado',
        'Impressora travada',
      ],
    },
    {
      nome: 'voltar tudo para "Todos"',
      passos: [
        [STATUS, 'Aberto'],
        [CATEGORIA, 'Rede'],
        [BUSCA, 'vpn'],
        [STATUS, ''],
        [CATEGORIA, ''],
        [BUSCA, ''],
      ],
      filtros: { status: '', categoria: '', prioridade: '' },
      termo: '',
      ordenacao: Ordenacao.MAIS_ANTIGO_PRIMEIRO,
      esperado: ORDEM_PADRAO,
    },
    {
      nome: 'combinar filtros que não encontram nada',
      passos: [
        [STATUS, 'Fechado'],
        [CATEGORIA, 'Rede'],
      ],
      filtros: { status: 'Fechado', categoria: 'Rede', prioridade: '' },
      termo: '',
      ordenacao: Ordenacao.MAIS_ANTIGO_PRIMEIRO,
      esperado: [],
    },
  ])(
    'roteiro "$nome": cards, contador, leitura única e campo de busca',
    ({ passos, filtros, termo, ordenacao, esperado }) => {
      const { repositorio, sessao } = montarCenarioCompleto();
      const lidos = repositorio.listarTodos();
      const espiao = vi.spyOn(repositorio, 'listarTodos');
      const { elemento } = criarPaginaLista({ repositorio, sessao });
      const campoBuscaInicial = elemento.querySelector(BUSCA);

      // Executa o roteiro nos controles reais da barra.
      passos.forEach(([seletor, valor]) =>
        mexerNoControle(elemento, seletor, valor),
      );

      // Cards = ordenar(filtrar(lidos)), na mesma ordem, e igual ao esperado fixo.
      const doDominio = ordenarChamados(
        filtrarChamados(lidos, filtros, termo),
        ordenacao,
      ).map((chamado) => chamado.titulo);
      expect(titulosDosCards(elemento)).toEqual(doDominio);
      expect(titulosDosCards(elemento)).toEqual(esperado);

      // Contador = número de cards (inclusive 0).
      expect(elemento.querySelectorAll('.card')).toHaveLength(esperado.length);
      expect(elemento.querySelector('.contador').textContent).toBe(
        esperado.length === 1 ? '1 chamado' : `${esperado.length} chamados`,
      );

      // Leitura única, mesmo elemento de busca e texto digitado preservado.
      expect(espiao).toHaveBeenCalledTimes(1);
      expect(elemento.querySelector(BUSCA)).toBe(campoBuscaInicial);
      expect(campoBuscaInicial.value).toBe(termo);

      // Mensagens: "sem resultado" só quando há chamados e nenhum passa;
      // "cadastrado" nunca aparece aqui (o repositório tem chamados).
      expect(elemento.querySelector('.mensagem-vazia')).toBeNull();
      expect(elemento.querySelector('.mensagem-sem-resultado') !== null).toBe(
        esperado.length === 0,
      );
    },
  );
});

describe('criarPaginaLista - barra de controles e mensagens', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('cria a barra uma única vez: o campo de busca mantém elemento, valor e foco', () => {
    const { repositorio, sessao } = montarCenarioCompleto();
    const { elemento } = criarPaginaLista({ repositorio, sessao });
    document.body.append(elemento);
    const campo = /** @type {HTMLInputElement} */ (
      elemento.querySelector(BUSCA)
    );
    const barra = elemento.querySelector('[role="search"]');
    campo.focus();

    mexerNoControle(elemento, BUSCA, 'rede');
    mexerNoControle(elemento, STATUS, 'Aberto');
    mexerNoControle(elemento, ORDENACAO, Ordenacao.MAIS_RECENTE_PRIMEIRO);

    expect(elemento.querySelectorAll('[role="search"]')).toHaveLength(1);
    expect(elemento.querySelector('[role="search"]')).toBe(barra);
    expect(elemento.querySelector(BUSCA)).toBe(campo);
    expect(campo.value).toBe('rede');
    expect(document.activeElement).toBe(campo);
  });

  it('não relê o repositório após várias mudanças de controles', () => {
    const { repositorio, sessao } = montarCenarioCompleto();
    const espiao = vi.spyOn(repositorio, 'listarTodos');
    const { elemento } = criarPaginaLista({ repositorio, sessao });

    mexerNoControle(elemento, STATUS, 'Aberto');
    mexerNoControle(elemento, BUSCA, 'vpn');
    mexerNoControle(elemento, ORDENACAO, Ordenacao.MAIS_RECENTE_PRIMEIRO);
    mexerNoControle(elemento, STATUS, '');

    expect(espiao).toHaveBeenCalledTimes(1);
  });

  it('com chamados e nenhum correspondente, mostra "Nenhum chamado corresponde aos filtros." e não a de cadastro', () => {
    const { repositorio, sessao } = montarCenarioCompleto();
    const { elemento } = criarPaginaLista({ repositorio, sessao });

    mexerNoControle(elemento, BUSCA, 'texto que ninguém tem');

    expect(elemento.querySelector('.mensagem-sem-resultado').textContent).toBe(
      'Nenhum chamado corresponde aos filtros.',
    );
    expect(elemento.querySelector('.mensagem-vazia')).toBeNull();
    expect(elemento.querySelector('a[href="#/novo"]')).toBeNull();
  });

  it('sem chamados cadastrados, mesmo com busca digitada, mostra "Nenhum chamado cadastrado."', () => {
    const { repositorio, sessao } = montarCenario([]);
    const { elemento } = criarPaginaLista({ repositorio, sessao });

    mexerNoControle(elemento, BUSCA, 'qualquer coisa');

    expect(elemento.querySelector('.mensagem-vazia').textContent).toBe(
      'Nenhum chamado cadastrado.',
    );
    expect(elemento.querySelector('.mensagem-sem-resultado')).toBeNull();
  });

  it('o contador volta a refletir todos os cards ao limpar o filtro', () => {
    const { repositorio, sessao } = montarCenarioCompleto();
    const { elemento } = criarPaginaLista({ repositorio, sessao });

    mexerNoControle(elemento, CATEGORIA, 'Rede');
    expect(elemento.querySelector('.contador').textContent).toBe('2 chamados');

    mexerNoControle(elemento, CATEGORIA, '');
    expect(elemento.querySelector('.contador').textContent).toBe('6 chamados');
    expect(elemento.querySelectorAll('.card')).toHaveLength(6);
  });

  it('a ordem exibida é filtrar e depois ordenar (prioridade vence a data)', () => {
    const { repositorio, sessao } = montarCenarioCompleto();
    const { elemento } = criarPaginaLista({ repositorio, sessao });

    // Software: Erro no sistema (Crítica, 04/01) e Instalar editor (Média, 06/01).
    mexerNoControle(elemento, CATEGORIA, 'Software');
    mexerNoControle(elemento, ORDENACAO, Ordenacao.MAIS_RECENTE_PRIMEIRO);

    expect(titulosDosCards(elemento)).toEqual([
      'Erro no sistema',
      'Instalar editor',
    ]);
  });

  it('com erro de leitura, não cria a barra de controles', () => {
    const { sessao } = montarCenario([]);
    const repositorio = {
      listarTodos: vi.fn(() => {
        throw new Error('dados corrompidos');
      }),
    };
    const { elemento } = criarPaginaLista({ repositorio, sessao });

    expect(elemento.querySelector('[role="search"]')).toBeNull();
    expect(elemento.querySelector(BUSCA)).toBeNull();
    expect(elemento.querySelector('select')).toBeNull();
    expect(elemento.querySelector('[role="alert"]')).not.toBeNull();
  });
});
