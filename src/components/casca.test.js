// @vitest-environment jsdom
// Testes da casca: estrutura fixa, mensagem de perfil (Property 17) e destruição.

import { describe, expect, it, vi } from 'vitest';
import { Perfil } from '../domain/constantes.js';
import { criarSessao } from '../session/sessao.js';
import { LISTA_DE_USUARIOS } from '../session/usuarios-demo.js';
import { criarArmazenamentoEmMemoria } from '../testes/auxiliares.js';
import { criarCasca } from './casca.js';

const MENSAGEM_SOLICITANTE =
  'Como Solicitante, você não pode assumir, mudar o status nem fechar chamados.';

/** Cria uma sessão real, com armazenamento em memória, já no usuário inicial. */
function criarSessaoCom(nomeInicial) {
  const armazenamento = criarArmazenamentoEmMemoria();
  armazenamento.setItem('painel-de-chamados:usuario-atual', nomeInicial);
  return criarSessao(armazenamento);
}

/** Simula o usuário escolhendo uma opção no seletor da casca. */
function escolher(elemento, nome) {
  const select = elemento.querySelector('select#seletor-usuario');
  select.value = nome;
  select.dispatchEvent(new Event('change', { bubbles: true }));
}

/** Texto da mensagem de perfil, ou null quando ela não existe. */
function lerMensagem(elemento) {
  const area = elemento.querySelector('.mensagem-perfil');
  return area.textContent === '' ? null : area.textContent;
}

// Pares fixos (origem, destino): cada tipo de troca com todos os destinos da lista.
const TROCAS = [
  // Solicitante para Atendente
  ['Ana', 'Carlos'],
  ['Ana', 'Diego'],
  ['Beatriz', 'Carlos'],
  ['Beatriz', 'Diego'],
  // Atendente para Solicitante
  ['Carlos', 'Ana'],
  ['Carlos', 'Beatriz'],
  ['Diego', 'Ana'],
  ['Diego', 'Beatriz'],
  // Solicitante para Solicitante
  ['Ana', 'Beatriz'],
  ['Beatriz', 'Ana'],
  // Atendente para Atendente
  ['Carlos', 'Diego'],
  ['Diego', 'Carlos'],
];

describe('Property 17: mensagem de perfil acompanha o usuário atual', () => {
  it.each(TROCAS)(
    'trocando de %s para %s, a mensagem existe só se o destino é Solicitante e o seletor mostra o destino',
    (origem, destino) => {
      const sessao = criarSessaoCom(origem);
      const { elemento } = criarCasca({ sessao });

      escolher(elemento, destino);

      const perfilDestino = LISTA_DE_USUARIOS.find(
        (usuario) => usuario.nome === destino,
      ).perfil;
      const esperada =
        perfilDestino === Perfil.SOLICITANTE ? MENSAGEM_SOLICITANTE : null;
      expect(lerMensagem(elemento)).toBe(esperada);

      const selecionadas = [...elemento.querySelectorAll('option')].filter(
        (opcao) => opcao.selected,
      );
      expect(selecionadas.map((opcao) => opcao.value)).toEqual([destino]);
    },
  );

  it.each(LISTA_DE_USUARIOS.map((usuario) => [usuario.nome, usuario.perfil]))(
    'no estado inicial com %s (%s), a mensagem existe só para Solicitante',
    (nome, perfil) => {
      const { elemento } = criarCasca({ sessao: criarSessaoCom(nome) });

      expect(lerMensagem(elemento)).toBe(
        perfil === Perfil.SOLICITANTE ? MENSAGEM_SOLICITANTE : null,
      );
    },
  );

  it('a mensagem aparece em um único parágrafo, nunca duplicada após várias trocas', () => {
    const { elemento } = criarCasca({ sessao: criarSessaoCom('Ana') });

    escolher(elemento, 'Beatriz');
    escolher(elemento, 'Carlos');
    escolher(elemento, 'Ana');

    expect(elemento.querySelectorAll('.mensagem-perfil p')).toHaveLength(1);
  });
});

describe('criarCasca: estrutura', () => {
  it('tem exatamente um main, com id "conteudo", devolvido como areaPrincipal', () => {
    const { elemento, areaPrincipal } = criarCasca({
      sessao: criarSessaoCom('Ana'),
    });

    const mains = elemento.querySelectorAll('main');
    expect(mains).toHaveLength(1);
    expect(mains[0]).toBe(areaPrincipal);
    expect(areaPrincipal.id).toBe('conteudo');
  });

  it.each([
    ['Chamados', '#/'],
    ['Novo chamado', '#/novo'],
    ['Resumo', '#/resumo'],
  ])('a navegação tem o link "%s" para %s', (texto, hash) => {
    const { elemento } = criarCasca({ sessao: criarSessaoCom('Ana') });

    const links = [...elemento.querySelectorAll('header nav a')];
    const link = links.find((a) => a.textContent === texto);

    expect(link).toBeDefined();
    expect(link.getAttribute('href')).toBe(hash);
  });

  it('o header tem título e o seletor de usuário', () => {
    const { elemento } = criarCasca({ sessao: criarSessaoCom('Ana') });

    const cabecalho = elemento.querySelector('header');
    expect(cabecalho.querySelector('h1').textContent).toBe(
      'Painel de Chamados',
    );
    expect(cabecalho.querySelector('select#seletor-usuario')).not.toBeNull();
  });
});

describe('criarCasca: destruir', () => {
  it('cancela as duas assinaturas (seletor e mensagem) em aoMudarUsuario', () => {
    const cancelar = vi.fn();
    const sessaoFalsa = {
      obterUsuarioAtual: () => LISTA_DE_USUARIOS[0],
      obterPerfilAtual: () => Perfil.SOLICITANTE,
      selecionarUsuario: vi.fn(),
      aoMudarUsuario: vi.fn(() => cancelar),
    };
    const { destruir } = criarCasca({ sessao: sessaoFalsa });

    expect(sessaoFalsa.aoMudarUsuario).toHaveBeenCalledTimes(2);
    expect(cancelar).not.toHaveBeenCalled();

    destruir();

    expect(cancelar).toHaveBeenCalledTimes(2);
  });

  it('depois de destruir, a mensagem e o seletor não acompanham mais a sessão', () => {
    const sessao = criarSessaoCom('Ana');
    const { elemento, destruir } = criarCasca({ sessao });

    destruir();
    sessao.selecionarUsuario('Carlos');

    expect(lerMensagem(elemento)).toBe(MENSAGEM_SOLICITANTE);
    expect(elemento.querySelector('select').value).toBe('Ana');
  });
});
