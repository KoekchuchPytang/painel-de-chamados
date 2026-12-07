// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { criarPaginaResumo } from './pagina-resumo.js';
import { Status } from '../domain/constantes.js';
import { criarChamadoDeTeste } from '../testes/auxiliares.js';

/** Repositório falso: devolve a lista informada ou lança erro. */
function repositorioCom(lista) {
  return { listarTodos: () => lista };
}

/** Lê o número mostrado ao lado do badge com o texto informado. */
function quantidadeDe(elemento, textoBadge) {
  const linhas = [...elemento.querySelectorAll('.contador-resumo')];
  const linha = linhas.find(
    (l) => l.querySelector('.badge').textContent === textoBadge,
  );
  return linha.querySelector('.quantidade-resumo').textContent;
}

describe('criarPaginaResumo', () => {
  it('mostra o total e os contadores por status e prioridade', () => {
    const { elemento } = criarPaginaResumo({
      repositorio: repositorioCom([
        criarChamadoDeTeste({ status: Status.ABERTO, prioridade: 'Alta' }),
        criarChamadoDeTeste({ status: Status.ABERTO, prioridade: 'Baixa' }),
        criarChamadoDeTeste({ status: Status.FECHADO, prioridade: 'Alta' }),
      ]),
    });

    expect(elemento.querySelector('.total-resumo').textContent).toContain('3');
    expect(quantidadeDe(elemento, Status.ABERTO)).toBe('2');
    expect(quantidadeDe(elemento, Status.FECHADO)).toBe('1');
    expect(quantidadeDe(elemento, Status.RESOLVIDO)).toBe('0');
    expect(quantidadeDe(elemento, 'Alta')).toBe('2');
    expect(quantidadeDe(elemento, 'Baixa')).toBe('1');
  });

  it('com lista vazia mostra todos os contadores com zero', () => {
    const { elemento } = criarPaginaResumo({ repositorio: repositorioCom([]) });

    const quantidades = [...elemento.querySelectorAll('.quantidade-resumo')];
    // 4 status + 4 prioridades.
    expect(quantidades).toHaveLength(8);
    expect(quantidades.every((q) => q.textContent === '0')).toBe(true);
    expect(elemento.querySelector('.total-resumo').textContent).toContain('0');
  });

  it('mostra o alerta de erro quando a leitura falha', () => {
    const repositorio = {
      listarTodos() {
        throw new Error('falha');
      },
    };
    const { elemento } = criarPaginaResumo({ repositorio });

    expect(elemento.querySelector('[role="alert"]').textContent).toBe(
      'Não foi possível carregar os chamados. Tente novamente.',
    );
    expect(elemento.querySelector('.contador-resumo')).toBeNull();
  });
});
