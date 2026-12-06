// @vitest-environment jsdom
// Testes do seletor de usuário: opções, seleção inicial, troca e destruição.

import { describe, expect, it, vi } from 'vitest';
import { criarSessao } from '../session/sessao.js';
import { LISTA_DE_USUARIOS } from '../session/usuarios-demo.js';
import { criarArmazenamentoEmMemoria } from '../testes/auxiliares.js';
import { criarSeletorUsuario } from './seletor-usuario.js';

/** Cria uma sessão real (armazenamento em memória) com `selecionarUsuario` espionado. */
function criarSessaoEspionada(nomeInicial) {
  const armazenamento = criarArmazenamentoEmMemoria();
  if (nomeInicial) {
    armazenamento.setItem('painel-de-chamados:usuario-atual', nomeInicial);
  }
  const sessao = criarSessao(armazenamento);
  const selecionar = vi.spyOn(sessao, 'selecionarUsuario');
  return { sessao, selecionar };
}

/** Simula o usuário escolhendo uma opção no select. */
function escolher(select, nome) {
  select.value = nome;
  select.dispatchEvent(new Event('change', { bubbles: true }));
}

describe('criarSeletorUsuario', () => {
  it('liga o label ao select pelo id "seletor-usuario"', () => {
    const { sessao } = criarSessaoEspionada();
    const { elemento } = criarSeletorUsuario(sessao);

    const rotulo = elemento.querySelector('label');
    expect(rotulo.getAttribute('for')).toBe('seletor-usuario');
    expect(rotulo.textContent).toBe('Usuário');
    expect(elemento.querySelector('select#seletor-usuario')).not.toBeNull();
  });

  it('tem uma opção por usuário da lista, na mesma ordem, com texto "Nome (Perfil)"', () => {
    const { sessao } = criarSessaoEspionada();
    const { elemento } = criarSeletorUsuario(sessao);

    const opcoes = [...elemento.querySelectorAll('option')];

    expect(opcoes.map((opcao) => opcao.value)).toEqual(
      LISTA_DE_USUARIOS.map((usuario) => usuario.nome),
    );
    expect(opcoes.map((opcao) => opcao.textContent)).toEqual(
      LISTA_DE_USUARIOS.map((usuario) => `${usuario.nome} (${usuario.perfil})`),
    );
  });

  it.each(LISTA_DE_USUARIOS.map((usuario) => [usuario.nome]))(
    'só a opção do usuário atual (%s) fica selecionada',
    (nome) => {
      const { sessao } = criarSessaoEspionada(nome);
      const { elemento } = criarSeletorUsuario(sessao);

      const selecionadas = [...elemento.querySelectorAll('option')].filter(
        (opcao) => opcao.selected,
      );

      expect(selecionadas.map((opcao) => opcao.value)).toEqual([nome]);
    },
  );

  it.each([['Carlos'], ['Beatriz'], ['Diego']])(
    'ao escolher %s, chama selecionarUsuario uma única vez com esse nome',
    (nome) => {
      const { sessao, selecionar } = criarSessaoEspionada('Ana');
      const { elemento } = criarSeletorUsuario(sessao);

      escolher(elemento.querySelector('select'), nome);

      expect(selecionar).toHaveBeenCalledTimes(1);
      expect(selecionar).toHaveBeenCalledWith(nome);
      expect(sessao.obterUsuarioAtual().nome).toBe(nome);
    },
  );

  it('cada mudança chama selecionarUsuario uma vez (duas mudanças, duas chamadas)', () => {
    const { sessao, selecionar } = criarSessaoEspionada('Ana');
    const { elemento } = criarSeletorUsuario(sessao);
    const select = elemento.querySelector('select');

    escolher(select, 'Carlos');
    escolher(select, 'Diego');

    expect(selecionar).toHaveBeenCalledTimes(2);
  });

  it('acompanha a sessão quando o usuário muda por outro caminho', () => {
    const { sessao } = criarSessaoEspionada('Ana');
    const { elemento } = criarSeletorUsuario(sessao);

    sessao.selecionarUsuario('Beatriz');

    expect(elemento.querySelector('select').value).toBe('Beatriz');
  });

  it('destruir cancela a assinatura em aoMudarUsuario', () => {
    const cancelar = vi.fn();
    const sessaoFalsa = {
      obterUsuarioAtual: () => LISTA_DE_USUARIOS[0],
      selecionarUsuario: vi.fn(),
      aoMudarUsuario: vi.fn(() => cancelar),
    };
    const { destruir } = criarSeletorUsuario(sessaoFalsa);

    expect(sessaoFalsa.aoMudarUsuario).toHaveBeenCalledTimes(1);
    expect(cancelar).not.toHaveBeenCalled();

    destruir();

    expect(cancelar).toHaveBeenCalledTimes(1);
  });

  it('depois de destruir, o select não acompanha mais a sessão', () => {
    const { sessao } = criarSessaoEspionada('Ana');
    const { elemento, destruir } = criarSeletorUsuario(sessao);

    destruir();
    sessao.selecionarUsuario('Diego');

    expect(elemento.querySelector('select').value).toBe('Ana');
  });

  it.each([['input'], ['input[type="text"]'], ['input[type="password"]']])(
    'não tem campo de texto nem de senha (%s)',
    (seletorCss) => {
      const { sessao } = criarSessaoEspionada();
      const { elemento } = criarSeletorUsuario(sessao);

      expect(elemento.querySelector(seletorCss)).toBeNull();
    },
  );
});
