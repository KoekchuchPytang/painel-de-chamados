// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { criarChamadoDeTeste } from '../testes/auxiliares.js';
import { criarListaChamados } from './lista-chamados.js';

// Monta uma lista de chamados com ids e títulos distintos, nesta ordem fixa.
function montarChamados(titulos) {
  return titulos.map((titulo, indice) =>
    criarChamadoDeTeste({ id: `chamado-${indice + 1}`, titulo }),
  );
}

// Lê os títulos exibidos pelos cards, na ordem em que aparecem na lista.
function titulosDaLista(lista) {
  return [...lista.querySelectorAll('li .card h3 a')].map(
    (link) => link.textContent,
  );
}

// Listas fixas de títulos, de tamanhos diferentes.
const LISTAS = [
  ['um chamado', ['A']],
  ['dois chamados', ['A', 'B']],
  ['cinco chamados', ['E', 'D', 'C', 'B', 'A']],
];

describe('criarListaChamados', () => {
  it('é um <ul class="lista-chamados">', () => {
    const lista = criarListaChamados(montarChamados(['A']));

    expect(lista.tagName).toBe('UL');
    expect(lista.classList.contains('lista-chamados')).toBe(true);
  });

  it.each(LISTAS)(
    'gera um <li> com um card por chamado: %s',
    (_nome, titulos) => {
      const lista = criarListaChamados(montarChamados(titulos));

      expect(lista.querySelectorAll(':scope > li')).toHaveLength(
        titulos.length,
      );
      expect(lista.querySelectorAll('li > article.card')).toHaveLength(
        titulos.length,
      );
    },
  );

  it.each(LISTAS)('preserva a ordem recebida: %s', (_nome, titulos) => {
    const lista = criarListaChamados(montarChamados(titulos));

    expect(titulosDaLista(lista)).toEqual(titulos);
  });

  it('não reordena por título nem por id', () => {
    const lista = criarListaChamados(montarChamados(['C', 'A', 'B']));

    expect(titulosDaLista(lista)).toEqual(['C', 'A', 'B']);
  });

  it('com lista vazia, gera um <ul> sem itens e sem mensagem', () => {
    const lista = criarListaChamados([]);

    expect(lista.tagName).toBe('UL');
    expect(lista.children).toHaveLength(0);
    expect(lista.textContent).toBe('');
  });
});
