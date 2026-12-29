// @vitest-environment jsdom
// Testes dos comentários na tela de detalhe.
import { act, cleanup, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Comentario } from '../domain/modelo-chamado';
import { criarChamadoRecente, renderizarApp } from '../testes/renderizar-app';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.location.hash = '';
});

function abrirDetalhe(comentarios: Comentario[] = []) {
  const app = renderizarApp({
    chamados: [criarChamadoRecente({ comentarios })],
    hash: '#/chamado/chamado-teste-1',
  });
  act(() => app.sessao.selecionarUsuario('Carlos'));
  return app;
}

async function comentar(texto: string) {
  const usuario = userEvent.setup();
  if (texto) {
    await usuario.type(screen.getByLabelText('Comentário'), texto);
  }
  await usuario.click(screen.getByRole('button', { name: 'Comentar' }));
}

describe('comentários do detalhe', () => {
  it('adicionar grava com o autor atual, mostra o texto e limpa o campo', async () => {
    const { repositorio } = abrirDetalhe();
    const atualizar = vi.spyOn(repositorio, 'atualizar');

    await comentar('Vou verificar a fonte.');

    expect(atualizar).toHaveBeenCalledTimes(1);
    expect(atualizar.mock.calls[0][0].comentarios[0].autor).toBe('Carlos');
    expect(screen.getByText('Vou verificar a fonte.')).toBeTruthy();
    expect(
      (screen.getByLabelText('Comentário') as HTMLTextAreaElement).value,
    ).toBe('');
  });

  it.each([[''], ['   ']])(
    'texto %j é recusado com o motivo do domínio e não grava',
    async (texto) => {
      const { repositorio } = abrirDetalhe();
      const atualizar = vi.spyOn(repositorio, 'atualizar');

      await comentar(texto);

      expect(screen.getByRole('alert').textContent).toBe(
        'O comentário não pode ficar vazio.',
      );
      expect(atualizar).not.toHaveBeenCalled();
    },
  );

  it('texto com HTML aparece literal, sem criar elemento', async () => {
    const { container } = abrirDetalhe();

    await comentar('<b>x</b>');

    expect(screen.getByText('<b>x</b>')).toBeTruthy();
    expect(container.querySelector('.comentario b')).toBeNull();
  });

  it('vários comentários aparecem na ordem da lista', () => {
    const data = new Date('2025-03-19T13:00:00Z');
    abrirDetalhe([
      { autor: 'Carlos', texto: 'primeiro', data },
      { autor: 'Diego', texto: 'segundo', data },
      { autor: 'Carlos', texto: 'terceiro', data },
    ]);

    const textos = Array.from(
      document.querySelectorAll('[data-campo="comentario-texto"]'),
    ).map((elemento) => elemento.textContent);

    expect(textos).toEqual(['primeiro', 'segundo', 'terceiro']);
  });
});
