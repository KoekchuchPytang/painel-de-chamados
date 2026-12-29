// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, screen, within } from '@testing-library/react';
import { criarChamadoRecente, renderizarApp } from '../testes/renderizar-app';

// Lê a quantidade que aparece ao lado de um badge (ex.: "Aberto" -> "2").
function quantidadeDe(nome: string): string {
  const linha = screen.getByText(nome).closest('li');
  return within(linha as HTMLElement).getByText(/^\d+$/).textContent ?? '';
}

afterEach(() => {
  cleanup();
  window.location.hash = '';
});

describe('página de resumo', () => {
  it('sem chamados, mostra o total e todos os contadores com zero', () => {
    renderizarApp({ hash: '#/resumo' });
    expect(screen.getByText('Total de chamados: 0')).toBeTruthy();
    // 4 status + 4 prioridades, todos com 0.
    expect(screen.getAllByText('0')).toHaveLength(8);
  });

  it('conta os chamados por status e por prioridade', () => {
    renderizarApp({
      hash: '#/resumo',
      chamados: [
        criarChamadoRecente({ id: 'a', status: 'Aberto', prioridade: 'Alta' }),
        criarChamadoRecente({ id: 'b', status: 'Aberto', prioridade: 'Baixa' }),
        criarChamadoRecente({ id: 'c', status: 'Fechado', prioridade: 'Alta' }),
      ],
    });
    expect(screen.getByText('Total de chamados: 3')).toBeTruthy();
    expect(quantidadeDe('Aberto')).toBe('2');
    expect(quantidadeDe('Fechado')).toBe('1');
    expect(quantidadeDe('Alta')).toBe('2');
    expect(quantidadeDe('Crítica')).toBe('0');
  });
});
