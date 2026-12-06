// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { criarPaginaLista } from './pagina-lista.js';
import { criarRepositorioChamadosLocalStorage } from '../services/repositorio-chamados-local-storage.js';
import { criarSessao } from '../session/sessao.js';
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
