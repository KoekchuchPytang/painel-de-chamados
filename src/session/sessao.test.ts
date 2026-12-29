import { describe, it, expect, vi } from 'vitest';
import { Acao, Perfil, Status } from '../domain/constantes';
import { permiteAcao } from '../domain/permissoes';
import type { Chamado } from '../domain/modelo-chamado';
import { assumirChamado } from '../domain/regras-status';
import { criarSessao } from './sessao';
import { LISTA_DE_USUARIOS } from './usuarios-demo';
import type { UsuarioDemo } from './usuarios-demo';

// Espiona permiteAcao mantendo o comportamento real (vi.spyOn não funciona em namespace ESM).
vi.mock('../domain/permissoes', async (importarOriginal) => {
  const original =
    await importarOriginal<typeof import('../domain/permissoes')>();
  return { ...original, permiteAcao: vi.fn(original.permiteAcao) };
});

const CHAVE = 'painel-de-chamados:usuario-atual';

/** Armazenamento em memória no formato de localStorage (getItem e setItem). */
function criarArmazenamentoEmMemoria(inicial: Record<string, string> = {}) {
  const dados = new Map(Object.entries(inicial));
  return {
    getItem: (chave: string) =>
      dados.has(chave) ? (dados.get(chave) as string) : null,
    setItem: (chave: string, valor: unknown) => {
      dados.set(chave, String(valor));
    },
  };
}

const primeiroSolicitante = LISTA_DE_USUARIOS[0];
const atendente = LISTA_DE_USUARIOS[1];

describe('criarSessao', () => {
  it('usa o primeiro Solicitante quando não há valor guardado', () => {
    const sessao = criarSessao(criarArmazenamentoEmMemoria());

    expect(sessao.obterUsuarioAtual()).toBe(primeiroSolicitante);
  });

  it('não interrompe a criação quando a leitura do armazenamento falha', () => {
    const armazenamento = {
      getItem: () => {
        throw new Error('leitura indisponível');
      },
      setItem: () => {},
    };

    const sessao = criarSessao(armazenamento);

    expect(sessao.obterUsuarioAtual()).toBe(primeiroSolicitante);
  });

  it('mantém o usuário em memória quando a escrita no armazenamento falha', () => {
    const armazenamento = {
      getItem: () => null,
      setItem: () => {
        throw new Error('escrita indisponível');
      },
    };
    const sessao = criarSessao(armazenamento);

    expect(() => sessao.selecionarUsuario(atendente.nome)).not.toThrow();
    expect(sessao.obterUsuarioAtual()).toBe(atendente);
  });

  it('usa o nome do usuário atual como solicitante e o objeto para assumir um chamado', () => {
    const sessao = criarSessao(criarArmazenamentoEmMemoria());
    sessao.selecionarUsuario(atendente.nome);
    const usuario = sessao.obterUsuarioAtual();
    const chamado = {
      solicitante: sessao.obterUsuarioAtual().nome,
      status: Status.ABERTO,
    } as unknown as Chamado;

    const resultado = assumirChamado(
      chamado,
      usuario,
      new Date('2025-01-10T10:00:00Z'),
    );

    expect(chamado.solicitante).toBe(atendente.nome);
    expect(resultado.sucesso).toBe(true);
    expect(resultado.chamado!.responsavel).toBe(atendente.nome);
    expect(resultado.chamado!.status).toBe(Status.EM_ANDAMENTO);
  });
});

describe('obterUsuarioAtual', () => {
  it('devolve o usuário guardado no armazenamento', () => {
    const sessao = criarSessao(
      criarArmazenamentoEmMemoria({ [CHAVE]: atendente.nome }),
    );

    expect(sessao.obterUsuarioAtual()).toBe(atendente);
  });
});

describe('selecionarUsuario', () => {
  it('troca o usuário atual e grava só o nome no armazenamento', () => {
    const armazenamento = criarArmazenamentoEmMemoria();
    const sessao = criarSessao(armazenamento);

    sessao.selecionarUsuario(atendente.nome);

    expect(sessao.obterUsuarioAtual()).toBe(atendente);
    expect(armazenamento.getItem(CHAVE)).toBe(atendente.nome);
  });
});

describe('aoMudarUsuario', () => {
  it('avisa o ouvinte a cada mudança e para de avisar depois de cancelar', () => {
    const sessao = criarSessao(criarArmazenamentoEmMemoria());
    const ouvinte = vi.fn();

    const cancelar = sessao.aoMudarUsuario(ouvinte);
    sessao.selecionarUsuario(atendente.nome);
    cancelar();
    sessao.selecionarUsuario(primeiroSolicitante.nome);

    expect(ouvinte).toHaveBeenCalledTimes(1);
    expect(ouvinte).toHaveBeenCalledWith(atendente);
  });

  it('não avisa o ouvinte quando o usuário escolhido já é o atual', () => {
    const sessao = criarSessao(criarArmazenamentoEmMemoria());
    const ouvinte = vi.fn();

    sessao.aoMudarUsuario(ouvinte);
    sessao.selecionarUsuario(primeiroSolicitante.nome);

    expect(ouvinte).not.toHaveBeenCalled();
  });
});

describe('persistência da escolha de usuário', () => {
  // Feature: dominio-e-dados, Property 16: selecionar um usuário da lista persiste a escolha e ela sobrevive a uma nova sessão sobre o mesmo armazenamento
  // Validates: Requirements 13.3, 13.4
  it.each(
    LISTA_DE_USUARIOS.map((usuario): [string, UsuarioDemo] => [
      usuario.nome,
      usuario,
    ]),
  )(
    'persiste a escolha de %s e a restaura em uma nova sessão',
    (_nome, usuario) => {
      // Começa com outro usuário guardado, para que a seleção seja sempre uma mudança.
      const outro = LISTA_DE_USUARIOS.find(
        (candidato) => candidato !== usuario,
      );
      const armazenamento = criarArmazenamentoEmMemoria({
        [CHAVE]: outro!.nome,
      });
      const sessao = criarSessao(armazenamento);

      sessao.selecionarUsuario(usuario.nome);

      expect(sessao.obterUsuarioAtual()).toBe(usuario);
      expect(armazenamento.getItem(CHAVE)).toBe(usuario.nome);

      const novaSessao = criarSessao(armazenamento);

      expect(novaSessao.obterUsuarioAtual()).toBe(usuario);
      expect(novaSessao.obterUsuarioAtual().perfil).toBe(usuario.perfil);
    },
  );
});

describe('valor guardado inválido', () => {
  const nomes = LISTA_DE_USUARIOS.map((usuario) => usuario.nome);

  /** Gera textos que não são o nome exato de nenhum usuário da lista. */
  function gerarTextosInvalidos() {
    const textos = [
      '',
      ' ',
      '\t',
      '\n',
      'null',
      'undefined',
      'usuário',
      'Solicitante',
      'Atendente',
    ];
    for (const nome of nomes) {
      textos.push(
        nome.toLowerCase(),
        nome.toUpperCase(),
        nome.slice(0, -1),
        nome.slice(1),
        ` ${nome}`,
        `${nome} `,
        `${nome}\n`,
        `${nome}${nome}`,
        `${nome}1`,
        `x${nome}`,
        nome.split('').reverse().join(''),
        nome.replace(/./, (letra) => letra.toLowerCase()),
        nome.replace(/./, (letra) => letra.toUpperCase() + letra),
        JSON.stringify(nome),
      );
    }
    for (let i = 0; i < 40; i += 1) {
      textos.push(`usuario-${i}`, String(i));
    }
    return [...new Set(textos)].filter((texto) => !nomes.includes(texto));
  }

  const textosInvalidos = gerarTextosInvalidos();

  it('gera ao menos 100 textos inválidos de teste', () => {
    expect(textosInvalidos.length).toBeGreaterThanOrEqual(100);
  });

  // Feature: dominio-e-dados, Property 17: valor guardado inválido ou ausente sempre cai para o primeiro Solicitante da lista
  // Validates: Requirements 13.5, 13.6
  it.each(textosInvalidos.map((texto) => [JSON.stringify(texto), texto]))(
    'usa o primeiro Solicitante quando o valor guardado é %s',
    (_descricao, texto) => {
      const sessao = criarSessao(
        criarArmazenamentoEmMemoria({ [CHAVE]: texto }),
      );

      expect(sessao.obterUsuarioAtual()).toBe(primeiroSolicitante);
    },
  );
});

describe('notificação de mudança de usuário', () => {
  /** Combinações de (ouvintes registrados, ouvintes cancelados antes da mudança). */
  const combinacoes = [];
  for (let total = 0; total <= 6; total += 1) {
    for (let cancelados = 0; cancelados <= total; cancelados += 1) {
      combinacoes.push([total, cancelados]);
    }
  }

  // Feature: dominio-e-dados, Property 18: mudar de usuário notifica cada ouvinte registrado exatamente uma vez
  // Validates: Requirements 13.7
  it.each(combinacoes)(
    'com %i ouvintes e %i cancelados, só os ativos são notificados uma vez',
    (total, cancelados) => {
      const sessao = criarSessao(criarArmazenamentoEmMemoria());
      const ouvintes = Array.from({ length: total }, () => vi.fn());
      const cancelamentos = ouvintes.map((ouvinte) =>
        sessao.aoMudarUsuario(ouvinte),
      );

      // Cancela os primeiros `cancelados` ouvintes antes da mudança.
      cancelamentos.slice(0, cancelados).forEach((cancelar) => cancelar());

      sessao.selecionarUsuario(atendente.nome);

      ouvintes.forEach((ouvinte, indice) => {
        if (indice < cancelados) {
          expect(ouvinte).not.toHaveBeenCalled();
        } else {
          expect(ouvinte).toHaveBeenCalledTimes(1);
          expect(ouvinte).toHaveBeenCalledWith(atendente);
        }
      });
    },
  );
});

describe('obterPerfilAtual', () => {
  it.each(
    LISTA_DE_USUARIOS.map((usuario): [string, UsuarioDemo] => [
      usuario.nome,
      usuario,
    ]),
  )('devolve o perfil de %s depois de escolhê-lo', (_nome, usuario) => {
    const outro = LISTA_DE_USUARIOS.find((candidato) => candidato !== usuario);
    const sessao = criarSessao(
      criarArmazenamentoEmMemoria({ [CHAVE]: outro!.nome }),
    );

    sessao.selecionarUsuario(usuario.nome);

    expect(sessao.obterPerfilAtual()).toBe(usuario.perfil);
  });
});

describe('podeExecutar', () => {
  const acoes = Object.values(Acao);

  it.each(
    LISTA_DE_USUARIOS.flatMap((usuario) =>
      acoes.map((acao): [string, Acao, UsuarioDemo] => [
        usuario.nome,
        acao,
        usuario,
      ]),
    ),
  )('delega a permiteAcao para %s na ação %s', (_nome, acao, usuario) => {
    const outro = LISTA_DE_USUARIOS.find((candidato) => candidato !== usuario);
    const sessao = criarSessao(
      criarArmazenamentoEmMemoria({ [CHAVE]: outro!.nome }),
    );
    sessao.selecionarUsuario(usuario.nome);
    vi.mocked(permiteAcao).mockClear();

    const resultado = sessao.podeExecutar(acao);

    expect(permiteAcao).toHaveBeenCalledTimes(1);
    expect(permiteAcao).toHaveBeenCalledWith(usuario.perfil, acao);
    expect(resultado).toBe(vi.mocked(permiteAcao).mock.results[0].value);
  });

  it.each(acoes)(
    'devolve false para Solicitante e true para Atendente na ação %s',
    (acao) => {
      const solicitante = LISTA_DE_USUARIOS.find(
        (u) => u.perfil === Perfil.SOLICITANTE,
      );
      const sessao = criarSessao(
        criarArmazenamentoEmMemoria({ [CHAVE]: solicitante!.nome }),
      );

      expect(sessao.podeExecutar(acao)).toBe(false);

      sessao.selecionarUsuario(atendente.nome);

      expect(sessao.podeExecutar(acao)).toBe(true);
    },
  );
});
