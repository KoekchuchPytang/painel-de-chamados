// @vitest-environment jsdom
// Prova que a infraestrutura do React funciona: renderização, rotas por hash e cliques.
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HashRouter, Link, Route, Routes } from 'react-router';

// Componente mínimo, só para este teste: um link e duas rotas
function AppDeTeste() {
  return (
    <HashRouter>
      <Link to="/detalhe">Ver detalhe</Link>
      <Routes>
        <Route path="/" element={<p>Tela inicial</p>} />
        <Route path="/detalhe" element={<p>Tela de detalhe</p>} />
      </Routes>
    </HashRouter>
  );
}

// Mostra um texto qualquer dentro de um parágrafo
function Texto({ conteudo }: { conteudo: string }) {
  return <p>{conteudo}</p>;
}

describe('infraestrutura do React', () => {
  afterEach(() => {
    cleanup();
    window.location.hash = '';
  });

  it('troca de rota ao clicar no link', async () => {
    const usuario = userEvent.setup();
    render(<AppDeTeste />);
    expect(screen.getByText('Tela inicial')).toBeTruthy();

    await usuario.click(screen.getByText('Ver detalhe'));

    expect(screen.getByText('Tela de detalhe')).toBeTruthy();
    expect(window.location.hash).toBe('#/detalhe');
  });

  it('mostra "**x**" como texto literal, sem criar elemento', () => {
    const { container } = render(<Texto conteudo="**x**" />);
    expect(screen.getByText('**x**')).toBeTruthy();
    expect(container.querySelector('strong')).toBeNull();
    expect(container.querySelector('b')).toBeNull();
  });
});
