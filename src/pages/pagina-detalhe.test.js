// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { criarPaginaDetalhe } from './pagina-detalhe.js';
import { criarRepositorioChamadosLocalStorage } from '../services/repositorio-chamados-local-storage.js';
import { criarSessao } from '../session/sessao.js';
import {
  criarArmazenamentoEmMemoria,
  criarChamadoDeTeste,
} from '../testes/auxiliares.js';
import { HASH_LISTA } from '../components/rotas.js';
import { criarPaginaLista } from './pagina-lista.js';
import { formatarDataHora } from '../components/formatacao.js';
import { Perfil, Status } from '../domain/constantes.js';
import {
  assumirChamado,
  mudarStatus,
  reabrirChamado,
} from '../domain/regras-status.js';

// As funções do domínio continuam reais, mas envolvidas em vi.fn para podermos
// conferir quantas vezes foram chamadas e com quais argumentos.
vi.mock('../domain/regras-status.js', async (importarOriginal) => {
  const original = await importarOriginal();
  return {
    ...original,
    assumirChamado: vi.fn(original.assumirChamado),
    mudarStatus: vi.fn(original.mudarStatus),
    reabrirChamado: vi.fn(original.reabrirChamado),
  };
});

const MENSAGEM_ERRO = 'Não foi possível carregar o chamado. Tente novamente.';

// Ids com caracteres especiais (já decodificados, como chegam do roteador).
const IDS_ESPECIAIS = [
  ['espaço', 'a b'],
  ['interrogação', 'a?b'],
  ['cerquilha', 'a#b'],
  ['porcentagem', '100%'],
  ['acento', 'ação'],
  ['e comercial', 'x&y=z'],
  ['aspas', 'a"b\'c'],
  ['tag', '<b>x</b>'],
];

/** Repositório e sessão reais sobre armazenamento em memória. */
function montarCenario() {
  const repositorio = criarRepositorioChamadosLocalStorage(
    criarArmazenamentoEmMemoria(),
  );
  const sessao = criarSessao(criarArmazenamentoEmMemoria());
  return { repositorio, sessao };
}

/** Repositório real cujo armazenamento falha ao ler (simula erro de leitura). */
function montarCenarioComErroDeLeitura() {
  const armazenamento = criarArmazenamentoEmMemoria();
  armazenamento.getItem = () => {
    throw new Error('falha de leitura');
  };
  return {
    repositorio: criarRepositorioChamadosLocalStorage(armazenamento),
    sessao: criarSessao(criarArmazenamentoEmMemoria()),
  };
}

/** Confere que a página tem exatamente um link para a lista. */
function linksParaLista(elemento) {
  return [...elemento.querySelectorAll('a')].filter(
    (a) => a.getAttribute('href') === HASH_LISTA,
  );
}

describe('criarPaginaDetalhe: chamado encontrado', () => {
  it('mostra todos os campos do chamado salvo', () => {
    const dependencias = montarCenario();
    const salvo = dependencias.repositorio.salvar(
      criarChamadoDeTeste({
        titulo: 'Impressora parada',
        descricao: 'Linha 1\nLinha 2',
        categoria: 'Hardware',
        solicitante: 'Ana',
        responsavel: 'Bruno',
        comentarios: [
          { autor: 'Ana', texto: 'a', data: new Date('2025-03-10T12:00:00Z') },
          {
            autor: 'Bruno',
            texto: 'b',
            data: new Date('2025-03-10T13:00:00Z'),
          },
        ],
      }),
    );
    const { elemento } = criarPaginaDetalhe(dependencias, salvo.id);
    const texto = (nome) =>
      elemento.querySelector(`[data-campo="${nome}"]`).textContent;
    expect(elemento.querySelector('h2').textContent).toBe('Impressora parada');
    expect(texto('descricao')).toBe('Linha 1\nLinha 2');
    expect(texto('categoria')).toBe('Hardware');
    expect(texto('solicitante')).toBe('Ana');
    expect(texto('responsavel')).toBe('Bruno');
    expect(texto('comentarios')).toBe('Comentários: 2');
    expect(texto('dataCriacao')).toMatch(/^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/);
  });

  it('mostra "Sem responsável" quando o chamado salvo não tem responsável', () => {
    const dependencias = montarCenario();
    const salvo = dependencias.repositorio.salvar(
      criarChamadoDeTeste({ responsavel: null }),
    );
    const { elemento } = criarPaginaDetalhe(dependencias, salvo.id);
    expect(
      elemento.querySelector('[data-campo="responsavel"]').textContent,
    ).toBe('Sem responsável');
  });

  it('mostra só o chamado pedido quando há vários', () => {
    const dependencias = montarCenario();
    dependencias.repositorio.salvar(criarChamadoDeTeste({ titulo: 'Outro' }));
    const alvo = dependencias.repositorio.salvar(
      criarChamadoDeTeste({ titulo: 'Alvo' }),
    );
    const { elemento } = criarPaginaDetalhe(dependencias, alvo.id);
    expect(elemento.querySelector('h2').textContent).toBe('Alvo');
    expect(elemento.querySelectorAll('.detalhe-chamado')).toHaveLength(1);
  });

  it('lê o repositório exatamente 1 vez, com o id recebido', () => {
    const dependencias = montarCenario();
    const salvo = dependencias.repositorio.salvar(criarChamadoDeTeste());
    const espiao = vi.spyOn(dependencias.repositorio, 'buscarPorId');
    criarPaginaDetalhe(dependencias, salvo.id);
    expect(espiao).toHaveBeenCalledTimes(1);
    expect(espiao).toHaveBeenCalledWith(salvo.id);
  });

  it('não mostra alerta ao abrir o chamado', () => {
    const dependencias = montarCenario();
    const salvo = dependencias.repositorio.salvar(criarChamadoDeTeste());
    const { elemento } = criarPaginaDetalhe(dependencias, salvo.id);
    expect(elemento.querySelector('[role="alert"]')).toBeNull();
  });

  it('tem um link para a lista', () => {
    const dependencias = montarCenario();
    const salvo = dependencias.repositorio.salvar(criarChamadoDeTeste());
    const { elemento } = criarPaginaDetalhe(dependencias, salvo.id);
    expect(linksParaLista(elemento)).toHaveLength(1);
  });

  it('mostra o texto do chamado salvo como texto literal', () => {
    const dependencias = montarCenario();
    const carga = '<img src=x onerror=alert(1)>';
    const salvo = dependencias.repositorio.salvar(
      criarChamadoDeTeste({ titulo: carga, descricao: '<b>x</b>\n<i>y</i>' }),
    );
    const { elemento } = criarPaginaDetalhe(dependencias, salvo.id);
    expect(elemento.querySelector('h2').textContent).toBe(carga);
    expect(elemento.querySelector('[data-campo="descricao"]').textContent).toBe(
      '<b>x</b>\n<i>y</i>',
    );
    expect(elemento.querySelector('img, b, i, script')).toBeNull();
  });
});

describe('criarPaginaDetalhe: chamado inexistente', () => {
  it('mostra "Chamado não encontrado." sem dados do chamado', () => {
    const dependencias = montarCenario();
    dependencias.repositorio.salvar(criarChamadoDeTeste());
    const { elemento } = criarPaginaDetalhe(dependencias, 'nao-existe');
    expect(elemento.textContent).toContain('Chamado não encontrado.');
    expect(elemento.querySelector('.detalhe-chamado')).toBeNull();
    expect(elemento.querySelector('h2')).toBeNull();
    expect(elemento.querySelector('[role="alert"]')).toBeNull();
  });

  it('não mostra ações (região de ações vazia)', () => {
    const { elemento } = criarPaginaDetalhe(montarCenario(), 'nao-existe');
    expect(elemento.querySelector('.regiao-acoes').children).toHaveLength(0);
    expect(elemento.querySelector('.regiao-acoes button')).toBeNull();
  });

  it('tem um link para a lista', () => {
    const { elemento } = criarPaginaDetalhe(montarCenario(), 'nao-existe');
    expect(linksParaLista(elemento)).toHaveLength(1);
  });

  it('lê o repositório exatamente 1 vez', () => {
    const dependencias = montarCenario();
    const espiao = vi.spyOn(dependencias.repositorio, 'buscarPorId');
    criarPaginaDetalhe(dependencias, 'nao-existe');
    expect(espiao).toHaveBeenCalledTimes(1);
  });

  it.each(IDS_ESPECIAIS)(
    'id com %s é repassado intacto ao repositório e mostra "não encontrado"',
    (_nome, id) => {
      const dependencias = montarCenario();
      const espiao = vi.spyOn(dependencias.repositorio, 'buscarPorId');
      const { elemento } = criarPaginaDetalhe(dependencias, id);
      expect(espiao).toHaveBeenCalledTimes(1);
      expect(espiao).toHaveBeenCalledWith(id);
      expect(elemento.textContent).toContain('Chamado não encontrado.');
      expect(linksParaLista(elemento)).toHaveLength(1);
    },
  );
});

describe('criarPaginaDetalhe: erro de leitura', () => {
  it('mostra alerta com a mensagem e não mostra dados', () => {
    const { elemento } = criarPaginaDetalhe(
      montarCenarioComErroDeLeitura(),
      'qualquer',
    );
    const alerta = elemento.querySelector('[role="alert"]');
    expect(alerta).not.toBeNull();
    expect(alerta.textContent).toBe(MENSAGEM_ERRO);
    expect(elemento.querySelector('.detalhe-chamado')).toBeNull();
    expect(elemento.textContent).not.toContain('Chamado não encontrado.');
  });

  it('não mostra ações', () => {
    const { elemento } = criarPaginaDetalhe(
      montarCenarioComErroDeLeitura(),
      'qualquer',
    );
    expect(elemento.querySelector('.regiao-acoes').children).toHaveLength(0);
    expect(elemento.querySelector('.regiao-acoes button')).toBeNull();
  });

  it('tem um link para a lista', () => {
    const { elemento } = criarPaginaDetalhe(
      montarCenarioComErroDeLeitura(),
      'qualquer',
    );
    expect(linksParaLista(elemento)).toHaveLength(1);
  });

  it('não lança erro para fora da página e lê 1 vez', () => {
    const dependencias = montarCenarioComErroDeLeitura();
    const espiao = vi.spyOn(dependencias.repositorio, 'buscarPorId');
    expect(() => criarPaginaDetalhe(dependencias, 'x')).not.toThrow();
    expect(espiao).toHaveBeenCalledTimes(1);
  });
});

describe('criarPaginaDetalhe: destruir', () => {
  it('devolve destruir que pode ser chamado sem erro', () => {
    const { destruir } = criarPaginaDetalhe(montarCenario(), 'x');
    expect(() => destruir()).not.toThrow();
  });
});

// ---------------------------------------------------------------------------
// Property 15: cada botão chama a função de domínio certa 1 vez e grava o resultado
// ---------------------------------------------------------------------------

const DATA_FIXA = new Date('2025-03-11T15:30:00Z');
const ATENDENTE = { nome: 'Carlos', perfil: Perfil.ATENDENTE };

// Cada caso: botão clicado, chamado de partida, função de domínio esperada
// (com os argumentos depois do chamado), resultado esperado e botões que
// devem aparecer depois da transição.
const CASOS_ACOES = [
  {
    nome: 'Assumir',
    acao: 'assumir',
    partida: { status: Status.ABERTO, responsavel: null },
    funcao: assumirChamado,
    argumentos: [ATENDENTE, DATA_FIXA],
    novoStatus: Status.EM_ANDAMENTO,
    novoResponsavel: 'Carlos',
    botoesDepois: ['avancar'],
  },
  {
    nome: 'Avançar status',
    acao: 'avancar',
    partida: {
      status: Status.EM_ANDAMENTO,
      responsavel: 'Diego',
      comentarios: [
        {
          autor: 'Diego',
          texto: 'Resolvido',
          data: new Date('2025-03-10T13:00:00Z'),
        },
      ],
    },
    funcao: mudarStatus,
    argumentos: [Status.RESOLVIDO, Perfil.ATENDENTE, DATA_FIXA],
    novoStatus: Status.RESOLVIDO,
    novoResponsavel: 'Diego',
    botoesDepois: ['reabrir', 'fechar'],
  },
  {
    nome: 'Reabrir',
    acao: 'reabrir',
    partida: { status: Status.RESOLVIDO, responsavel: 'Diego' },
    funcao: reabrirChamado,
    argumentos: [Perfil.ATENDENTE, DATA_FIXA],
    novoStatus: Status.EM_ANDAMENTO,
    novoResponsavel: 'Diego',
    botoesDepois: ['avancar'],
  },
  {
    nome: 'Fechar',
    acao: 'fechar',
    partida: { status: Status.RESOLVIDO, responsavel: 'Diego' },
    funcao: mudarStatus,
    argumentos: [Status.FECHADO, Perfil.ATENDENTE, DATA_FIXA],
    novoStatus: Status.FECHADO,
    novoResponsavel: 'Diego',
    botoesDepois: [],
  },
];

const FUNCOES_DE_DOMINIO = [assumirChamado, mudarStatus, reabrirChamado];

/** Lê o texto de um campo (data-campo) dentro de um elemento. */
function lerCampo(elemento, nome) {
  return elemento.querySelector(`[data-campo="${nome}"]`).textContent;
}

describe('criarPaginaDetalhe: Property 15, clique chama o domínio e grava', () => {
  beforeEach(() => {
    // Zera só as chamadas; a implementação real dos vi.fn é mantida.
    vi.clearAllMocks();
  });

  it.each(CASOS_ACOES)(
    '$nome: chama o domínio 1 vez, grava e mostra o novo estado',
    ({
      acao,
      partida,
      funcao,
      argumentos,
      novoStatus,
      novoResponsavel,
      botoesDepois,
    }) => {
      const dependencias = montarCenario();
      dependencias.sessao.selecionarUsuario(ATENDENTE.nome);
      const obterDataAtual = vi.fn(() => DATA_FIXA);
      const salvo = dependencias.repositorio.salvar(
        criarChamadoDeTeste(partida),
      );
      const antes = dependencias.repositorio.buscarPorId(salvo.id);
      const espiaAtualizar = vi.spyOn(dependencias.repositorio, 'atualizar');

      const { elemento } = criarPaginaDetalhe(
        { ...dependencias, obterDataAtual },
        salvo.id,
      );
      // A criação da página pode ler o relógio (para o aviso de parado),
      // mas não pode ter chamado o domínio da ação. Zeramos a contagem do relógio.
      obterDataAtual.mockClear();
      elemento.querySelector(`[data-acao="${acao}"]`).click();

      // Relógio lido 2 vezes: 1 para a ação e 1 ao redesenhar o detalhe (aviso de parado).
      // Só a função da tabela é chamada, 1 vez, com os argumentos certos.
      expect(obterDataAtual).toHaveBeenCalledTimes(2);
      expect(funcao).toHaveBeenCalledTimes(1);
      expect(funcao).toHaveBeenCalledWith(antes, ...argumentos);
      const outras = FUNCOES_DE_DOMINIO.filter((f) => f !== funcao);
      expect(outras.map((f) => f.mock.calls.length)).toEqual([0, 0]);
      // A data entregue ao domínio é a mesma instância lida do relógio.
      expect(funcao.mock.calls[0].at(-1)).toBe(DATA_FIXA);

      // atualizar: 1 vez, com o Chamado devolvido pelo domínio.
      const devolvido = funcao.mock.results[0].value.chamado;
      expect(espiaAtualizar).toHaveBeenCalledTimes(1);
      expect(espiaAtualizar.mock.calls[0][0]).toBe(devolvido);

      // Tela: novo status, responsável e data de atualização; sem alerta.
      expect(lerCampo(elemento, 'status')).toBe(novoStatus);
      expect(lerCampo(elemento, 'responsavel')).toBe(novoResponsavel);
      expect(lerCampo(elemento, 'dataAtualizacao')).toBe(
        formatarDataHora(DATA_FIXA),
      );
      expect(lerCampo(elemento, 'dataAtualizacao')).not.toBe(
        formatarDataHora(antes.dataAtualizacao),
      );
      expect(elemento.querySelector('[role="alert"]')).toBeNull();

      // Repositório: o chamado gravado tem a mesma transição.
      const gravado = dependencias.repositorio.buscarPorId(salvo.id);
      expect(gravado.status).toBe(novoStatus);
      expect(gravado.responsavel).toBe(novoResponsavel);
      expect(gravado.dataAtualizacao.getTime()).toBe(DATA_FIXA.getTime());

      // As ações são reavaliadas para o novo status.
      const botoes = [...elemento.querySelectorAll('.regiao-acoes button')].map(
        (b) => b.getAttribute('data-acao'),
      );
      expect(botoes).toEqual(botoesDepois);
    },
  );

  it.each(CASOS_ACOES)(
    '$nome: a lista aberta depois mostra o mesmo status e responsável',
    ({ acao, partida, novoStatus, novoResponsavel }) => {
      const dependencias = montarCenario();
      dependencias.sessao.selecionarUsuario(ATENDENTE.nome);
      const salvo = dependencias.repositorio.salvar(
        criarChamadoDeTeste(partida),
      );
      const { elemento } = criarPaginaDetalhe(
        { ...dependencias, obterDataAtual: () => DATA_FIXA },
        salvo.id,
      );
      elemento.querySelector(`[data-acao="${acao}"]`).click();

      const lista = criarPaginaLista(dependencias).elemento;
      const cards = lista.querySelectorAll('.card');
      expect(cards).toHaveLength(1);
      expect(lerCampo(cards[0], 'status')).toBe(novoStatus);
      expect(lerCampo(cards[0], 'responsavel')).toBe(novoResponsavel);
    },
  );
});

// ---------------------------------------------------------------------------
// Property 16: recusa do domínio ou falha de gravação não altera nada
// ---------------------------------------------------------------------------

const COMENTARIO_DE_TESTE = {
  autor: 'Diego',
  texto: 'Resolvido',
  data: new Date('2025-03-10T13:00:00Z'),
};
const MOTIVO_SIMULADO = 'Motivo simulado: a transição não é permitida.';
const MOTIVO_REAL_SEM_COMENTARIO =
  'Para resolver o chamado, é necessário ao menos um comentário.';
const MENSAGEM_ERRO_GRAVACAO =
  'Não foi possível gravar a alteração do chamado. Tente novamente.';

// Cada cenário prepara a falha. `preparar` recebe as dependências e devolve a
// função que desfaz a falha para o próximo clique (ou null se não dá para desfazer).
const CENARIOS_DE_FALHA = [
  {
    nome: 'recusa real do domínio (Em andamento sem comentários)',
    comentarios: [],
    mensagem: MOTIVO_REAL_SEM_COMENTARIO,
    dominioRecusa: true,
    preparar: () => {},
    podeTerSucessoDepois: false,
  },
  {
    nome: 'recusa simulada com motivo conhecido',
    comentarios: [COMENTARIO_DE_TESTE],
    mensagem: MOTIVO_SIMULADO,
    dominioRecusa: true,
    // Só o primeiro clique é recusado; o segundo usa o domínio real.
    preparar: () =>
      mudarStatus.mockReturnValueOnce({
        sucesso: false,
        motivo: MOTIVO_SIMULADO,
      }),
    podeTerSucessoDepois: true,
  },
  {
    nome: 'atualizar do repositório lança erro',
    comentarios: [COMENTARIO_DE_TESTE],
    mensagem: MENSAGEM_ERRO_GRAVACAO,
    dominioRecusa: false,
    // Só a primeira gravação falha; a seguinte usa o atualizar real.
    preparar: ({ espiaAtualizar }) =>
      espiaAtualizar.mockImplementationOnce(() => {
        throw new Error('falha de gravação');
      }),
    podeTerSucessoDepois: true,
  },
];

const CENARIOS_COM_SUCESSO_DEPOIS = CENARIOS_DE_FALHA.filter(
  (cenario) => cenario.podeTerSucessoDepois,
);

// Cenários em que a falha se repete no segundo clique (a recusa é real).
const CENARIOS_QUE_FALHAM_DUAS_VEZES = CENARIOS_DE_FALHA.filter(
  (cenario) => !cenario.podeTerSucessoDepois,
);

/** Monta a página com um chamado Em andamento e o cenário de falha preparado. */
function montarPaginaComFalha(cenario) {
  const dependencias = montarCenario();
  dependencias.sessao.selecionarUsuario(ATENDENTE.nome);
  const salvo = dependencias.repositorio.salvar(
    criarChamadoDeTeste({
      status: Status.EM_ANDAMENTO,
      responsavel: 'Diego',
      comentarios: cenario.comentarios,
    }),
  );
  const espiaAtualizar = vi.spyOn(dependencias.repositorio, 'atualizar');
  cenario.preparar({ espiaAtualizar });
  const pagina = criarPaginaDetalhe(
    { ...dependencias, obterDataAtual: () => DATA_FIXA },
    salvo.id,
  );
  return { ...dependencias, ...pagina, id: salvo.id, espiaAtualizar };
}

/** Texto dos campos que a Property 16 diz que não podem mudar. */
function lerCamposExibidos(elemento) {
  return {
    status: lerCampo(elemento, 'status'),
    responsavel: lerCampo(elemento, 'responsavel'),
    dataAtualizacao: lerCampo(elemento, 'dataAtualizacao'),
  };
}

function clicarAvancar(elemento) {
  elemento.querySelector('[data-acao="avancar"]').click();
}

describe('criarPaginaDetalhe: Property 16, falhas não alteram nada', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each(CENARIOS_DE_FALHA)(
    '$nome: mostra um único alerta com a mensagem certa',
    (cenario) => {
      const { elemento } = montarPaginaComFalha(cenario);
      clicarAvancar(elemento);
      const alertas = elemento.querySelectorAll('[role="alert"]');
      expect(alertas).toHaveLength(1);
      expect(alertas[0].textContent).toBe(cenario.mensagem);
    },
  );

  it.each(CENARIOS_DE_FALHA)(
    '$nome: o chamado exibido (campos e DOM) continua igual',
    (cenario) => {
      const { elemento } = montarPaginaComFalha(cenario);
      const camposAntes = lerCamposExibidos(elemento);
      const detalheAntes = elemento.querySelector('.regiao-detalhe').innerHTML;
      const acoesAntes = elemento.querySelector('.regiao-acoes').innerHTML;
      clicarAvancar(elemento);
      expect(lerCamposExibidos(elemento)).toEqual(camposAntes);
      expect(camposAntes.status).toBe(Status.EM_ANDAMENTO);
      expect(elemento.querySelector('.regiao-detalhe').innerHTML).toBe(
        detalheAntes,
      );
      expect(elemento.querySelector('.regiao-acoes').innerHTML).toBe(
        acoesAntes,
      );
    },
  );

  it.each(CENARIOS_DE_FALHA)(
    '$nome: o chamado armazenado continua com os mesmos valores',
    (cenario) => {
      const { elemento, repositorio, id } = montarPaginaComFalha(cenario);
      const antes = repositorio.buscarPorId(id);
      clicarAvancar(elemento);
      expect(repositorio.buscarPorId(id)).toEqual(antes);
      expect(repositorio.listarTodos()).toHaveLength(1);
    },
  );

  it.each(CENARIOS_DE_FALHA)(
    '$nome: atualizar só é chamado quando o domínio não recusa',
    (cenario) => {
      const { elemento, espiaAtualizar } = montarPaginaComFalha(cenario);
      clicarAvancar(elemento);
      expect(espiaAtualizar).toHaveBeenCalledTimes(
        cenario.dominioRecusa ? 0 : 1,
      );
    },
  );

  it.each(CENARIOS_DE_FALHA)(
    '$nome: o botão continua disponível para novo clique',
    (cenario) => {
      const { elemento } = montarPaginaComFalha(cenario);
      clicarAvancar(elemento);
      const botoes = [...elemento.querySelectorAll('.regiao-acoes button')];
      expect(botoes.map((b) => b.getAttribute('data-acao'))).toEqual([
        'avancar',
      ]);
      expect(botoes[0].disabled).toBe(false);
    },
  );

  it.each(CENARIOS_QUE_FALHAM_DUAS_VEZES)(
    '$nome: clicar de novo (falha de novo) continua com um único alerta',
    (cenario) => {
      const { elemento } = montarPaginaComFalha(cenario);
      clicarAvancar(elemento);
      clicarAvancar(elemento);
      const alertas = elemento.querySelectorAll('[role="alert"]');
      expect(alertas).toHaveLength(1);
      expect(alertas[0].textContent).toBe(cenario.mensagem);
    },
  );

  it.each(CENARIOS_COM_SUCESSO_DEPOIS)(
    '$nome: clicar de novo (dá certo) deixa nenhum alerta',
    (cenario) => {
      const { elemento } = montarPaginaComFalha(cenario);
      clicarAvancar(elemento);
      clicarAvancar(elemento);
      expect(elemento.querySelectorAll('[role="alert"]')).toHaveLength(0);
    },
  );

  it.each(CENARIOS_COM_SUCESSO_DEPOIS)(
    '$nome: o alerta some após uma ação bem-sucedida',
    (cenario) => {
      const { elemento, repositorio, id } = montarPaginaComFalha(cenario);
      clicarAvancar(elemento);
      expect(elemento.querySelectorAll('[role="alert"]')).toHaveLength(1);
      // Segundo clique: a falha preparada já foi consumida, então dá certo.
      clicarAvancar(elemento);
      expect(elemento.querySelector('[role="alert"]')).toBeNull();
      expect(lerCampo(elemento, 'status')).toBe(Status.RESOLVIDO);
      expect(repositorio.buscarPorId(id).status).toBe(Status.RESOLVIDO);
    },
  );

  it.each(CENARIOS_DE_FALHA)(
    '$nome: o alerta some ao trocar de usuário',
    (cenario) => {
      const { elemento, sessao } = montarPaginaComFalha(cenario);
      clicarAvancar(elemento);
      expect(elemento.querySelectorAll('[role="alert"]')).toHaveLength(1);
      sessao.selecionarUsuario('Ana');
      expect(elemento.querySelector('[role="alert"]')).toBeNull();
    },
  );
});

// ---------------------------------------------------------------------------
// Ações e troca de usuário (Tarefa 4.11)
// ---------------------------------------------------------------------------

const MENSAGEM_FECHADO =
  'Um chamado Fechado é definitivo e não pode mais ser alterado.';

/** Monta a página com um chamado salvo, já com o usuário inicial selecionado. */
function montarPaginaComUsuario(nomeUsuario, dadosChamado) {
  const dependencias = montarCenario();
  dependencias.sessao.selecionarUsuario(nomeUsuario);
  const salvo = dependencias.repositorio.salvar(
    criarChamadoDeTeste(dadosChamado),
  );
  const espiaBuscar = vi.spyOn(dependencias.repositorio, 'buscarPorId');
  const espiaAtualizar = vi.spyOn(dependencias.repositorio, 'atualizar');
  const pagina = criarPaginaDetalhe(
    { ...dependencias, obterDataAtual: () => DATA_FIXA },
    salvo.id,
  );
  return {
    ...dependencias,
    ...pagina,
    id: salvo.id,
    espiaBuscar,
    espiaAtualizar,
  };
}

/** Lista os data-acao dos botões presentes na página. */
function listarBotoes(elemento) {
  return [...elemento.querySelectorAll('.regiao-acoes button')].map((b) =>
    b.getAttribute('data-acao'),
  );
}

describe('criarPaginaDetalhe: troca de usuário reavalia os botões', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each([
    ['Ana', 'Carlos', [], ['assumir']],
    ['Carlos', 'Ana', ['assumir'], []],
    ['Carlos', 'Diego', ['assumir'], ['assumir']],
    ['Ana', 'Beatriz', [], []],
  ])(
    'de %s para %s: botões %j viram %j sem reler o repositório',
    (de, para, antes, depois) => {
      const { elemento, sessao, espiaBuscar } = montarPaginaComUsuario(de, {
        status: Status.ABERTO,
        responsavel: null,
      });
      expect(listarBotoes(elemento)).toEqual(antes);
      sessao.selecionarUsuario(para);
      expect(listarBotoes(elemento)).toEqual(depois);
      // Só a leitura inicial: a troca não relê o repositório.
      expect(espiaBuscar).toHaveBeenCalledTimes(1);
    },
  );

  it('a troca de usuário não redesenha os dados do chamado', () => {
    const { elemento, sessao } = montarPaginaComUsuario('Ana', {
      status: Status.ABERTO,
      responsavel: null,
    });
    const detalheAntes = elemento.querySelector('.detalhe-chamado');
    sessao.selecionarUsuario('Carlos');
    expect(elemento.querySelector('.detalhe-chamado')).toBe(detalheAntes);
  });
});

describe('criarPaginaDetalhe: Solicitante não vê botões', () => {
  it.each([
    ['Ana', Status.ABERTO],
    ['Ana', Status.EM_ANDAMENTO],
    ['Ana', Status.RESOLVIDO],
    ['Beatriz', Status.ABERTO],
    ['Beatriz', Status.EM_ANDAMENTO],
    ['Beatriz', Status.RESOLVIDO],
  ])('%s com chamado %s: nenhum botão', (nome, status) => {
    const { elemento } = montarPaginaComUsuario(nome, {
      status,
      responsavel: status === Status.ABERTO ? null : 'Diego',
    });
    expect(elemento.querySelector('.regiao-acoes button')).toBeNull();
  });
});

describe('criarPaginaDetalhe: chamado Fechado', () => {
  it.each([['Carlos'], ['Diego'], ['Ana'], ['Beatriz']])(
    '%s vê a mensagem definitiva e nenhum botão',
    (nome) => {
      const { elemento } = montarPaginaComUsuario(nome, {
        status: Status.FECHADO,
        responsavel: 'Diego',
      });
      expect(elemento.querySelector('.regiao-acoes').textContent).toBe(
        MENSAGEM_FECHADO,
      );
      expect(elemento.querySelector('.regiao-acoes button')).toBeNull();
    },
  );

  it('fechar o chamado e trocar de usuário mantém a mensagem e nenhum botão', () => {
    const { elemento, sessao } = montarPaginaComUsuario('Carlos', {
      status: Status.RESOLVIDO,
      responsavel: 'Diego',
    });
    elemento.querySelector('[data-acao="fechar"]').click();
    sessao.selecionarUsuario('Diego');
    expect(elemento.querySelector('.regiao-acoes').textContent).toBe(
      MENSAGEM_FECHADO,
    );
    expect(elemento.querySelector('.regiao-acoes button')).toBeNull();
  });
});

describe('criarPaginaDetalhe: ação de um usuário, outro usuário vê o novo estado', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each([
    ['Diego', ['avancar']],
    ['Ana', []],
  ])(
    'Carlos assume, depois %s vê o estado novo sem reler (botões %j)',
    (outro, botoesEsperados) => {
      const { elemento, sessao, espiaBuscar } = montarPaginaComUsuario(
        'Carlos',
        { status: Status.ABERTO, responsavel: null },
      );
      elemento.querySelector('[data-acao="assumir"]').click();
      sessao.selecionarUsuario(outro);

      expect(lerCampo(elemento, 'status')).toBe(Status.EM_ANDAMENTO);
      expect(lerCampo(elemento, 'responsavel')).toBe('Carlos');
      expect(listarBotoes(elemento)).toEqual(botoesEsperados);
      expect(espiaBuscar).toHaveBeenCalledTimes(1);
    },
  );
});

describe('criarPaginaDetalhe: destruir cancela a assinatura da sessão', () => {
  it('trocar de usuário depois de destruir não altera os botões', () => {
    const { elemento, sessao, destruir } = montarPaginaComUsuario('Ana', {
      status: Status.ABERTO,
      responsavel: null,
    });
    destruir();
    sessao.selecionarUsuario('Carlos');
    expect(elemento.querySelector('.regiao-acoes button')).toBeNull();
  });

  it('trocar de usuário depois de destruir não limpa o alerta', () => {
    const { elemento, sessao, destruir } = montarPaginaComUsuario('Carlos', {
      status: Status.EM_ANDAMENTO,
      responsavel: 'Diego',
      comentarios: [],
    });
    clicarAvancar(elemento);
    expect(elemento.querySelectorAll('[role="alert"]')).toHaveLength(1);
    destruir();
    sessao.selecionarUsuario('Ana');
    expect(elemento.querySelectorAll('[role="alert"]')).toHaveLength(1);
    expect(listarBotoes(elemento)).toEqual(['avancar']);
  });
});

describe('criarPaginaDetalhe: assinatura da sessão', () => {
  it('chamado encontrado assina a sessão 1 vez', () => {
    const dependencias = montarCenario();
    const salvo = dependencias.repositorio.salvar(criarChamadoDeTeste());
    const espiaAssinar = vi.spyOn(dependencias.sessao, 'aoMudarUsuario');
    criarPaginaDetalhe(dependencias, salvo.id);
    expect(espiaAssinar).toHaveBeenCalledTimes(1);
  });

  it('chamado inexistente não assina a sessão', () => {
    const dependencias = montarCenario();
    const espiaAssinar = vi.spyOn(dependencias.sessao, 'aoMudarUsuario');
    criarPaginaDetalhe(dependencias, 'nao-existe');
    expect(espiaAssinar).not.toHaveBeenCalled();
  });

  it('erro de leitura não assina a sessão', () => {
    const dependencias = montarCenarioComErroDeLeitura();
    const espiaAssinar = vi.spyOn(dependencias.sessao, 'aoMudarUsuario');
    criarPaginaDetalhe(dependencias, 'qualquer');
    expect(espiaAssinar).not.toHaveBeenCalled();
  });
});

describe('criarPaginaDetalhe: a ação lê o usuário no momento do clique', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('botão antigo clicado depois de trocar para outro Atendente usa o novo usuário', () => {
    const { elemento, sessao, repositorio, id } = montarPaginaComUsuario(
      'Carlos',
      { status: Status.ABERTO, responsavel: null },
    );
    // Guarda o botão desenhado para Carlos; a troca redesenha, mas este botão ainda reage ao clique.
    const botaoAntigo = elemento.querySelector('[data-acao="assumir"]');
    sessao.selecionarUsuario('Diego');
    botaoAntigo.click();

    expect(assumirChamado).toHaveBeenCalledTimes(1);
    expect(assumirChamado.mock.calls[0][1]).toEqual({
      nome: 'Diego',
      perfil: Perfil.ATENDENTE,
    });
    expect(repositorio.buscarPorId(id).responsavel).toBe('Diego');
    expect(lerCampo(elemento, 'responsavel')).toBe('Diego');
  });

  it('botão antigo clicado depois de trocar para Solicitante é recusado e não grava', () => {
    const { elemento, sessao, repositorio, id, espiaAtualizar } =
      montarPaginaComUsuario('Carlos', {
        status: Status.ABERTO,
        responsavel: null,
      });
    const botaoAntigo = elemento.querySelector('[data-acao="assumir"]');
    sessao.selecionarUsuario('Ana');
    botaoAntigo.click();

    expect(elemento.querySelectorAll('[role="alert"]')).toHaveLength(1);
    expect(espiaAtualizar).not.toHaveBeenCalled();
    expect(repositorio.buscarPorId(id).status).toBe(Status.ABERTO);
    expect(lerCampo(elemento, 'status')).toBe(Status.ABERTO);
  });

  it('botão Avançar antigo usa o perfil atual: Solicitante não consegue avançar', () => {
    const { elemento, sessao, repositorio, id } = montarPaginaComUsuario(
      'Carlos',
      {
        status: Status.EM_ANDAMENTO,
        responsavel: 'Diego',
        comentarios: [COMENTARIO_DE_TESTE],
      },
    );
    const botaoAntigo = elemento.querySelector('[data-acao="avancar"]');
    sessao.selecionarUsuario('Ana');
    botaoAntigo.click();

    expect(mudarStatus.mock.calls[0][2]).toBe(Perfil.SOLICITANTE);
    expect(repositorio.buscarPorId(id).status).toBe(Status.EM_ANDAMENTO);
  });
});
