// @vitest-environment jsdom
// Testa a ponte temporária: usa páginas antigas falsas para ver se são
// montadas, recebem o id e são destruídas.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, screen } from '@testing-library/react';
import { renderizarApp } from '../testes/renderizar-app';

// vi.hoisted cria as funções antes do vi.mock (que o Vitest move para o topo).
const { destruirNovo, criarPaginaNovoFalsa, criarPaginaDetalheFalsa } =
  vi.hoisted(() => {
    const destruirNovo = vi.fn();
    return {
      destruirNovo,
      criarPaginaNovoFalsa: vi.fn(() => {
        const elemento = document.createElement('p');
        elemento.textContent = 'Página antiga: novo';
        return { elemento, destruir: destruirNovo };
      }),
      criarPaginaDetalheFalsa: vi.fn(() => {
        const elemento = document.createElement('p');
        elemento.textContent = 'Página antiga: detalhe';
        return { elemento, destruir: vi.fn() };
      }),
    };
  });
vi.mock('../pages/pagina-novo.js', () => ({
  criarPaginaNovo: criarPaginaNovoFalsa,
}));
vi.mock('../pages/pagina-detalhe.js', () => ({
  criarPaginaDetalhe: criarPaginaDetalheFalsa,
}));

afterEach(() => {
  cleanup();
  window.location.hash = '';
  vi.clearAllMocks();
});

describe('ponte para páginas antigas', () => {
  it('monta a página antiga em "#/novo" e a destrói ao sair da rota', () => {
    renderizarApp({ hash: '#/novo' });
    expect(screen.getByText('Página antiga: novo')).toBeTruthy();
    expect(destruirNovo).not.toHaveBeenCalled();

    // Sai da rota. O jsdom não dispara "popstate" ao trocar o hash (os navegadores
    // disparam), então o disparamos à mão para o HashRouter reagir.
    act(() => {
      window.location.hash = '#/resumo';
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(screen.queryByText('Página antiga: novo')).toBeNull();
    expect(destruirNovo).toHaveBeenCalledTimes(1);
  });

  it('em "#/chamado/<id>", entrega o id decodificado à página antiga', () => {
    renderizarApp({ hash: '#/chamado/a%3Fb' });
    expect(screen.getByText('Página antiga: detalhe')).toBeTruthy();
    expect(criarPaginaDetalheFalsa.mock.calls[0]).toEqual([
      expect.anything(),
      'a?b',
    ]);
  });
});
