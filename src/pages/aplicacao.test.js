// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { montarAplicacao } from './aplicacao.js';
import { criarCasca } from '../components/casca.js';
import { criarRepositorioChamadosLocalStorage } from '../services/repositorio-chamados-local-storage.js';
import { criarSessao } from '../session/sessao.js';
import {
  criarArmazenamentoEmMemoria,
  criarChamadoDeTeste,
} from '../testes/auxiliares.js';

/**
 * Sessão real (sobre armazenamento em memória) que também conta
 * quantos ouvintes estão registrados agora.
 */
function criarSessaoContadora(usuarioInicial = null) {
  const armazenamento = criarArmazenamentoEmMemoria();
  if (usuarioInicial) {
    armazenamento.setItem('painel-de-chamados:usuario-atual', usuarioInicial);
  }
  const sessao = criarSessao(armazenamento);
  const original = sessao.aoMudarUsuario;
  const contagem = { registros: 0, cancelamentos: 0 };
  sessao.aoMudarUsuario = (ouvinte) => {
    contagem.registros += 1;
    const cancelarOriginal = original(ouvinte);
    let cancelado = false;
    return () => {
      if (!cancelado) {
        cancelado = true;
        contagem.cancelamentos += 1;
      }
      cancelarOriginal();
    };
  };
  sessao.ativos = () => contagem.registros - contagem.cancelamentos;
  return sessao;
}

/** Aplicações montadas no teste, para encerrar no afterEach. */
const aplicacoesAbertas = [];

/** Monta a aplicação em um #app novo, com o hash informado. */
function montar(hashInicial, titulos = [], usuarioInicial = null) {
  window.location.hash = hashInicial;
  const repositorio = criarRepositorioChamadosLocalStorage(
    criarArmazenamentoEmMemoria(),
  );
  // O repositório gera o id; fixamos o do primeiro chamado para que as
  // rotas de detalhe dos testes apontem para ele.
  vi.spyOn(crypto, 'randomUUID').mockReturnValueOnce('chamado-teste-1');
  for (const titulo of titulos) {
    repositorio.salvar(criarChamadoDeTeste({ titulo }));
  }
  const sessao = criarSessaoContadora(usuarioInicial);
  const raiz = document.createElement('div');
  raiz.id = 'app';
  const aplicacao = montarAplicacao({
    raiz,
    repositorio,
    sessao,
    janela: window,
  });
  aplicacoesAbertas.push(aplicacao);
  return { aplicacao, raiz, repositorio, sessao };
}

/** Quantos ouvintes só a casca registra (referência para a Property 18). */
function contarOuvintesDaCasca() {
  const sessao = criarSessaoContadora();
  criarCasca({ sessao });
  return sessao.ativos();
}

const DETALHE_EXISTENTE = '#/chamado/chamado-teste-1';
const DETALHE_INEXISTENTE = '#/chamado/nao-existe';

/** Ouvintes de aoMudarUsuario que cada página registra (além da casca). */
const OUVINTES_DA_PAGINA = {
  '#/': 0,
  '#/novo': 1,
  [DETALHE_EXISTENTE]: 1,
  [DETALHE_INEXISTENTE]: 0,
  '#/invalida': 0,
};

/** Muda o hash e renderiza sem esperar o evento assíncrono do jsdom. */
function navegarPara(hash) {
  window.location.hash = hash;
  window.dispatchEvent(new window.HashChangeEvent('hashchange'));
}

afterEach(() => {
  vi.restoreAllMocks();
  for (const aplicacao of aplicacoesAbertas) {
    aplicacao.parar();
  }
  aplicacoesAbertas.length = 0;
  window.location.hash = '';
});

describe('montarAplicacao', () => {
  it('coloca em #app uma casca com um <main> contendo exatamente uma página', () => {
    const { raiz } = montar('#/');

    expect(raiz.children).toHaveLength(1);
    expect(raiz.firstElementChild.classList).toContain('casca');
    const mains = raiz.querySelectorAll('main');
    expect(mains).toHaveLength(1);
    expect(mains[0].children).toHaveLength(1);
  });

  it('com hash válido já presente ao iniciar, mostra a página dessa rota', () => {
    const { raiz } = montar('#/', ['Impressora quebrada', 'Sem internet']);

    const titulos = [...raiz.querySelectorAll('.card-titulo')].map((t) =>
      t.textContent.trim(),
    );
    expect(titulos).toEqual(['Impressora quebrada', 'Sem internet']);
  });

  it('hash com "%" malformado mostra "não encontrada" sem consultar o repositório', () => {
    window.location.hash = '#/chamado/%E0%A4%A';
    const repositorio = criarRepositorioChamadosLocalStorage(
      criarArmazenamentoEmMemoria(),
    );
    const espiaoListar = vi.spyOn(repositorio, 'listarTodos');
    const espiaoBuscar = vi.spyOn(repositorio, 'buscarPorId');
    const raiz = document.createElement('div');
    aplicacoesAbertas.push(
      montarAplicacao({
        raiz,
        repositorio,
        sessao: criarSessaoContadora(),
        janela: window,
      }),
    );

    expect(raiz.querySelector('main').textContent).toContain(
      'Página não encontrada.',
    );
    expect(espiaoListar).not.toHaveBeenCalled();
    expect(espiaoBuscar).not.toHaveBeenCalled();
  });

  it('parar cancela todos os ouvintes da sessão (casca e página)', () => {
    const { aplicacao, sessao } = montar('#/');
    expect(sessao.ativos()).toBeGreaterThan(0);

    aplicacao.parar();

    expect(sessao.ativos()).toBe(0);
  });

  // Property 18: trocar de página cancela as inscrições da página anterior.
  // Cada caso é uma sequência: cada passo depende do anterior, por isso
  // a conferência acontece depois de cada navegação.
  // Validates: Requirements 1.4, 2.4, 13.11
  it.each([
    ['lista para detalhe', ['#/', DETALHE_EXISTENTE]],
    ['detalhe para lista', [DETALHE_EXISTENTE, '#/']],
    ['detalhe para novo', [DETALHE_EXISTENTE, '#/novo']],
    ['novo para rota inválida', ['#/novo', '#/invalida']],
    ['lista para detalhe inexistente', ['#/', DETALHE_INEXISTENTE]],
    ['detalhe inexistente para novo', [DETALHE_INEXISTENTE, '#/novo']],
    [
      'percurso por todas as rotas e volta',
      [
        '#/',
        '#/novo',
        DETALHE_EXISTENTE,
        DETALHE_INEXISTENTE,
        '#/invalida',
        DETALHE_EXISTENTE,
        '#/',
      ],
    ],
  ])(
    'Property 18: navegação %s deixa só os ouvintes da casca e da página atual',
    (_nome, hashes) => {
      const { raiz, sessao } = montar(hashes[0], ['Impressora quebrada']);
      const ouvintesDaCasca = contarOuvintesDaCasca();
      const areaPrincipal = raiz.querySelector('main');

      // Logo ao iniciar, a rota inicial também respeita a regra.
      expect(sessao.ativos()).toBe(
        ouvintesDaCasca + OUVINTES_DA_PAGINA[hashes[0]],
      );

      hashes.slice(1).forEach((hash) => {
        navegarPara(hash);

        expect(raiz.children).toHaveLength(1);
        expect(raiz.querySelectorAll('.casca')).toHaveLength(1);
        expect(raiz.querySelectorAll('main')).toHaveLength(1);
        expect(raiz.querySelector('main')).toBe(areaPrincipal);
        expect(areaPrincipal.children).toHaveLength(1);
        expect(sessao.ativos()).toBe(
          ouvintesDaCasca + OUVINTES_DA_PAGINA[hash],
        );
      });
    },
  );

  it.each([
    ['detalhe existente', DETALHE_EXISTENTE, 'Carlos', 'Ana'],
    ['novo chamado', '#/novo', 'Ana', 'Carlos'],
  ])(
    'Property 18: trocar de usuário não atualiza a página %s já removida',
    (_nome, hashDaPagina, usuarioInicial, outroUsuario) => {
      const { raiz, sessao } = montar(
        hashDaPagina,
        ['Impressora quebrada'],
        usuarioInicial,
      );
      const paginaAntiga = raiz.querySelector('main').firstElementChild;
      const textoAntes = paginaAntiga.textContent;
      navegarPara('#/invalida');
      expect(paginaAntiga.isConnected).toBe(false);

      sessao.selecionarUsuario(outroUsuario);

      // Se a página ainda estivesse inscrita, o texto dela teria mudado.
      expect(paginaAntiga.textContent).toBe(textoAntes);
    },
  );

  it('parar cancela tudo depois de passar por todas as rotas', () => {
    const { aplicacao, sessao } = montar('#/', ['Impressora quebrada']);
    [DETALHE_EXISTENTE, '#/novo', DETALHE_INEXISTENTE, '#/invalida'].forEach(
      navegarPara,
    );
    navegarPara('#/novo');
    expect(sessao.ativos()).toBeGreaterThan(0);

    aplicacao.parar();

    expect(sessao.ativos()).toBe(0);
  });
});

// Property 17 com a aplicação inteira: a mensagem de perfil e o seletor
// da casca continuam corretos em cada rota depois de trocar de usuário.
// Validates: Requirements 2.4, 2.6, 2.7
const ROTAS = [
  ['lista', '#/'],
  ['novo chamado', '#/novo'],
  ['detalhe existente', DETALHE_EXISTENTE],
  ['detalhe inexistente', DETALHE_INEXISTENTE],
  ['rota inválida', '#/invalida'],
];
const TROCAS_DE_USUARIO = [
  // [origem, destino, a mensagem deve existir?]
  ['Ana', 'Carlos', false],
  ['Carlos', 'Ana', true],
  ['Ana', 'Beatriz', true],
];
const CASOS_PROPERTY_17 = ROTAS.flatMap(([nomeRota, hash]) =>
  TROCAS_DE_USUARIO.map(([origem, destino, comMensagem]) => [
    nomeRota,
    hash,
    origem,
    destino,
    comMensagem,
  ]),
);

describe('Property 17: mensagem de perfil em cada rota', () => {
  it.each(CASOS_PROPERTY_17)(
    'rota %s (%s): trocando de %s para %s, mensagem existe = %s e o seletor mostra o destino',
    (_nomeRota, hash, origem, destino, comMensagem) => {
      const { raiz } = montar(hash, ['Impressora quebrada'], origem);
      const mensagemAntes = raiz.querySelectorAll('.mensagem-perfil p');
      expect(mensagemAntes).toHaveLength(origem === 'Carlos' ? 0 : 1);

      const select = raiz.querySelector('select#seletor-usuario');
      select.value = destino;
      select.dispatchEvent(new Event('change', { bubbles: true }));

      const mensagens = raiz.querySelectorAll('.mensagem-perfil p');
      expect(mensagens).toHaveLength(comMensagem ? 1 : 0);
      const selecionadas = [...select.querySelectorAll('option')].filter(
        (opcao) => opcao.selected,
      );
      expect(selecionadas.map((opcao) => opcao.value)).toEqual([destino]);
    },
  );

  it('a mensagem acompanha o perfil mesmo depois de navegar entre rotas', () => {
    const { raiz, sessao } = montar('#/', ['Impressora quebrada'], 'Ana');

    navegarPara('#/novo');
    sessao.selecionarUsuario('Carlos');
    navegarPara(DETALHE_EXISTENTE);

    expect(raiz.querySelectorAll('.mensagem-perfil p')).toHaveLength(0);

    sessao.selecionarUsuario('Beatriz');

    expect(raiz.querySelectorAll('.mensagem-perfil p')).toHaveLength(1);
  });
});

describe('index.html', () => {
  // O vitest roda na raiz do projeto, então o caminho é relativo a ela.
  const html = readFileSync('index.html', 'utf-8');

  it('declara o idioma pt-BR', () => {
    expect(html).toContain('lang="pt-BR"');
  });

  it('contém o elemento #app', () => {
    expect(html).toContain('id="app"');
  });
});
