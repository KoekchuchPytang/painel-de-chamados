// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { criarPaginaNaoEncontrada } from './pagina-nao-encontrada.js';

// Espiões no localStorage real: a página não deve tocá-lo.
const espiaoGetItem = vi.spyOn(Storage.prototype, 'getItem');
const espiaoSetItem = vi.spyOn(Storage.prototype, 'setItem');

afterEach(() => {
  espiaoGetItem.mockClear();
  espiaoSetItem.mockClear();
});

describe('criarPaginaNaoEncontrada', () => {
  it('mostra a mensagem "Página não encontrada."', () => {
    const { elemento } = criarPaginaNaoEncontrada();

    expect(elemento.textContent).toContain('Página não encontrada.');
  });

  it('tem um link para a lista (#/)', () => {
    const { elemento } = criarPaginaNaoEncontrada();

    const link = elemento.querySelector('a');
    expect(link).not.toBeNull();
    expect(link.getAttribute('href')).toBe('#/');
  });

  it('não acessa o localStorage real', () => {
    criarPaginaNaoEncontrada();

    expect(espiaoGetItem).not.toHaveBeenCalled();
    expect(espiaoSetItem).not.toHaveBeenCalled();
  });

  it('destruir pode ser chamado sem lançar erro', () => {
    const pagina = criarPaginaNaoEncontrada();

    expect(() => pagina.destruir()).not.toThrow();
  });
});
