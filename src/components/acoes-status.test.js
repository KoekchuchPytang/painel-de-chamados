// @vitest-environment jsdom
// Testes da Property 14: as ações visíveis dependem só do status e de podeExecutar.

import { describe, expect, it, vi } from 'vitest';
import { Acao, Status } from '../domain/constantes.js';
import * as regrasStatus from '../domain/regras-status.js';
import { criarSessao } from '../session/sessao.js';
import { LISTA_DE_USUARIOS } from '../session/usuarios-demo.js';
import {
  criarArmazenamentoEmMemoria,
  criarChamadoDeTeste,
} from '../testes/auxiliares.js';
import {
  ACOES_DE_STATUS,
  criarAcoesStatus,
  definirAcoesVisiveis,
} from './acoes-status.js';

// Espiões nas funções do domínio: o componente nunca deve chamá-las.
vi.mock('../domain/regras-status.js', async (importarOriginal) => {
  const original = await importarOriginal();
  return {
    ...original,
    assumirChamado: vi.fn(original.assumirChamado),
    mudarStatus: vi.fn(original.mudarStatus),
    reabrirChamado: vi.fn(original.reabrirChamado),
  };
});

const MENSAGEM_FECHADO =
  'Um chamado Fechado é definitivo e não pode mais ser alterado.';

const STATUS_DESCONHECIDO = 'Arquivado';

// Rótulos esperados para quem PODE executar tudo (Atendente), escritos à mão.
const ROTULOS_ESPERADOS_POR_STATUS = [
  [Status.ABERTO, ['Assumir']],
  [Status.EM_ANDAMENTO, ['Avançar status']],
  [Status.RESOLVIDO, ['Reabrir', 'Fechar']],
  [Status.FECHADO, []],
  [STATUS_DESCONHECIDO, []],
];

// status × usuário: Atendente vê os rótulos da tabela; Solicitante não vê nada.
const CASOS_STATUS_USUARIO = ROTULOS_ESPERADOS_POR_STATUS.flatMap(
  ([status, rotulosDoAtendente]) =>
    LISTA_DE_USUARIOS.map((usuario) => [
      status,
      usuario.nome,
      usuario.perfil,
      usuario.perfil === 'Atendente' ? rotulosDoAtendente : [],
    ]),
);

/** Cria a sessão real e seleciona o usuário pelo nome. */
function criarSessaoDoUsuario(nome) {
  const sessao = criarSessao(criarArmazenamentoEmMemoria());
  sessao.selecionarUsuario(nome);
  return sessao;
}

/** Texto dos botões, na ordem em que aparecem no DOM. */
function rotulosDosBotoes(regiao) {
  return Array.from(regiao.querySelectorAll('button')).map(
    (botao) => botao.textContent,
  );
}

describe('definirAcoesVisiveis (sem DOM)', () => {
  it.each(CASOS_STATUS_USUARIO)(
    'status %s, usuário %s (%s): rótulos visíveis %j',
    (status, nome, _perfil, rotulosEsperados) => {
      const sessao = criarSessaoDoUsuario(nome);

      const acoes = definirAcoesVisiveis(status, sessao.podeExecutar);

      expect(acoes.map((acao) => acao.rotulo)).toEqual(rotulosEsperados);
    },
  );

  it('só libera Fechar: em Resolvido aparece apenas Fechar', () => {
    const somenteFechar = (acao) => acao === Acao.FECHAR;

    const acoes = definirAcoesVisiveis(Status.RESOLVIDO, somenteFechar);

    expect(acoes.map((acao) => acao.rotulo)).toEqual(['Fechar']);
  });

  it('só libera Acao.MUDAR_STATUS: em Resolvido aparece apenas Reabrir', () => {
    const somenteMudarStatus = (acao) => acao === Acao.MUDAR_STATUS;

    const acoes = definirAcoesVisiveis(Status.RESOLVIDO, somenteMudarStatus);

    expect(acoes.map((acao) => acao.rotulo)).toEqual(['Reabrir']);
  });

  it('consulta podeExecutar com a ação de permissão de cada botão', () => {
    const podeExecutar = vi.fn(() => true);

    definirAcoesVisiveis(Status.RESOLVIDO, podeExecutar);

    expect(podeExecutar).toHaveBeenCalledWith(Acao.MUDAR_STATUS);
    expect(podeExecutar).toHaveBeenCalledWith(Acao.FECHAR);
  });

  it('mantém a tabela na ordem Assumir, Avançar status, Reabrir, Fechar', () => {
    expect(ACOES_DE_STATUS.map((acao) => acao.rotulo)).toEqual([
      'Assumir',
      'Avançar status',
      'Reabrir',
      'Fechar',
    ]);
  });
});

describe('criarAcoesStatus (com DOM)', () => {
  it.each(CASOS_STATUS_USUARIO)(
    'status %s, usuário %s (%s): botões no DOM %j',
    (status, nome, _perfil, rotulosEsperados) => {
      const sessao = criarSessaoDoUsuario(nome);
      const chamado = criarChamadoDeTeste({ status });

      const regiao = criarAcoesStatus({
        chamado,
        podeExecutar: sessao.podeExecutar,
        aoAcionar: vi.fn(),
      });

      // A ordem do DOM também é verificada (Reabrir antes de Fechar).
      expect(rotulosDosBotoes(regiao)).toEqual(rotulosEsperados);
    },
  );

  it('Resolvido para Solicitante: nenhum botão existe no DOM', () => {
    const regiao = criarAcoesStatus({
      chamado: criarChamadoDeTeste({ status: Status.RESOLVIDO }),
      podeExecutar: () => false,
      aoAcionar: vi.fn(),
    });

    expect(regiao.querySelector('button')).toBeNull();
  });

  it('com podeExecutar que só libera Fechar, só o botão Fechar existe em Resolvido', () => {
    const regiao = criarAcoesStatus({
      chamado: criarChamadoDeTeste({ status: Status.RESOLVIDO }),
      podeExecutar: (acao) => acao === Acao.FECHAR,
      aoAcionar: vi.fn(),
    });

    expect(rotulosDosBotoes(regiao)).toEqual(['Fechar']);
    expect(regiao.querySelector('[data-acao="reabrir"]')).toBeNull();
  });

  it.each([
    ['assumir', 'Assumir'],
    ['avancar', 'Avançar status'],
    ['reabrir', 'Reabrir'],
    ['fechar', 'Fechar'],
  ])('o botão %s é um button type="button" com o texto %s', (id, rotulo) => {
    const statusDePartida = ACOES_DE_STATUS.find(
      (acao) => acao.id === id,
    ).statusExigido;
    const regiao = criarAcoesStatus({
      chamado: criarChamadoDeTeste({ status: statusDePartida }),
      podeExecutar: () => true,
      aoAcionar: vi.fn(),
    });

    const botao = regiao.querySelector(`button[data-acao="${id}"]`);

    expect(botao.getAttribute('type')).toBe('button');
    expect(botao.textContent).toBe(rotulo);
  });

  it('Fechado com permissão: mostra a mensagem de chamado definitivo e nenhum botão', () => {
    const regiao = criarAcoesStatus({
      chamado: criarChamadoDeTeste({ status: Status.FECHADO }),
      podeExecutar: () => true,
      aoAcionar: vi.fn(),
    });

    expect(regiao.textContent).toBe(MENSAGEM_FECHADO);
    expect(regiao.querySelector('button')).toBeNull();
  });

  it('Fechado sem permissão: mostra a mesma mensagem', () => {
    const regiao = criarAcoesStatus({
      chamado: criarChamadoDeTeste({ status: Status.FECHADO }),
      podeExecutar: () => false,
      aoAcionar: vi.fn(),
    });

    expect(regiao.textContent).toBe(MENSAGEM_FECHADO);
  });

  it.each([
    [Status.ABERTO],
    [Status.EM_ANDAMENTO],
    [Status.RESOLVIDO],
    [STATUS_DESCONHECIDO],
  ])('em %s não mostra a mensagem de chamado definitivo', (status) => {
    const regiao = criarAcoesStatus({
      chamado: criarChamadoDeTeste({ status }),
      podeExecutar: () => true,
      aoAcionar: vi.fn(),
    });

    expect(regiao.textContent).not.toContain(MENSAGEM_FECHADO);
  });

  it.each([
    ['assumir', Status.ABERTO],
    ['avancar', Status.EM_ANDAMENTO],
    ['reabrir', Status.RESOLVIDO],
    ['fechar', Status.RESOLVIDO],
  ])(
    'clicar em %s chama aoAcionar uma vez com o descritor certo, sem chamar o domínio',
    (id, statusDePartida) => {
      const aoAcionar = vi.fn();
      const regiao = criarAcoesStatus({
        chamado: criarChamadoDeTeste({ status: statusDePartida }),
        podeExecutar: () => true,
        aoAcionar,
      });
      vi.clearAllMocks();

      regiao.querySelector(`button[data-acao="${id}"]`).click();

      const descritorEsperado = ACOES_DE_STATUS.find((acao) => acao.id === id);
      expect(aoAcionar).toHaveBeenCalledTimes(1);
      expect(aoAcionar).toHaveBeenCalledWith(descritorEsperado);
      expect(regrasStatus.assumirChamado).not.toHaveBeenCalled();
      expect(regrasStatus.mudarStatus).not.toHaveBeenCalled();
      expect(regrasStatus.reabrirChamado).not.toHaveBeenCalled();
    },
  );
});
