// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { criarChamadoRecente, renderizarApp } from '../testes/renderizar-app';

// O jsdom não implementa createObjectURL: trocamos por espiões.
const criarUrl = vi.fn<(blob: Blob) => string>(() => 'blob:falso');
const revogarUrl = vi.fn();

beforeEach(() => {
  URL.createObjectURL = criarUrl;
  URL.revokeObjectURL = revogarUrl;
  // Evita a navegação do jsdom ao clicar no link de download.
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  criarUrl.mockClear();
  revogarUrl.mockClear();
  window.location.hash = '';
});

// Lê o texto do arquivo que foi enviado para o download.
async function textoBaixado(): Promise<string> {
  return criarUrl.mock.calls[0][0].text();
}

describe('botão Exportar CSV', () => {
  it('sem chamados, fica desabilitado', () => {
    renderizarApp();
    const botao = screen.getByRole('button', { name: 'Exportar CSV' });
    expect((botao as HTMLButtonElement).disabled).toBe(true);
  });

  it('exporta só a lista filtrada, com BOM, e revoga a URL', async () => {
    const usuario = userEvent.setup();
    renderizarApp({
      chamados: [
        criarChamadoRecente({
          id: 'a',
          titulo: 'Chamado de rede',
          categoria: 'Rede',
        }),
        criarChamadoRecente({
          id: 'b',
          titulo: 'Chamado de hardware',
          categoria: 'Hardware',
        }),
      ],
    });
    await usuario.type(screen.getByRole('searchbox'), 'rede');
    await usuario.click(screen.getByRole('button', { name: 'Exportar CSV' }));

    // Blob.text() descarta o BOM ao decodificar, então conferimos os bytes.
    const bytes = new Uint8Array(await criarUrl.mock.calls[0][0].arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const texto = await textoBaixado();
    expect(texto).toContain('Chamado de rede');
    expect(texto).not.toContain('Chamado de hardware');
    expect(revogarUrl).toHaveBeenCalledWith('blob:falso');
  });
});
