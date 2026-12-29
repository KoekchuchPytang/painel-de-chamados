// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, screen } from '@testing-library/react';
import { renderizarApp } from '../testes/renderizar-app';

afterEach(() => {
  cleanup();
  window.location.hash = '';
});

describe('rotas da aplicação', () => {
  it('rota desconhecida mostra "Página não encontrada." com link para a lista', () => {
    renderizarApp({ hash: '#/nao-existe' });
    expect(screen.getByText('Página não encontrada.')).toBeTruthy();
    expect(
      screen
        .getByRole('link', { name: 'Voltar para a lista' })
        .getAttribute('href'),
    ).toBe('#/');
  });
});
