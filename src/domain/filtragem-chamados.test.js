// Testes de filtrarChamados. Rodam em Node: o domínio não usa DOM.

import { describe, expect, it } from 'vitest';
import { criarChamadoDeTeste } from '../testes/auxiliares.js';
import { FILTROS_VAZIOS, filtrarChamados } from './filtragem-chamados.js';

// Lista fixa em que cada filtro separa os chamados de um jeito diferente.
function criarLista() {
  return [
    criarChamadoDeTeste({
      id: 'c1',
      categoria: 'Hardware',
      prioridade: 'Baixa',
      status: 'Aberto',
    }),
    criarChamadoDeTeste({
      id: 'c2',
      categoria: 'Software',
      prioridade: 'Alta',
      status: 'Em andamento',
    }),
    criarChamadoDeTeste({
      id: 'c3',
      categoria: 'Rede',
      prioridade: 'Crítica',
      status: 'Resolvido',
    }),
    criarChamadoDeTeste({
      id: 'c4',
      categoria: 'Hardware',
      prioridade: 'Alta',
      status: 'Fechado',
    }),
    criarChamadoDeTeste({
      id: 'c5',
      categoria: 'Software',
      prioridade: 'Baixa',
      status: 'Aberto',
    }),
  ];
}

// Pega só os ids, para comparar o resultado de forma simples.
function ids(chamados) {
  return chamados.map((chamado) => chamado.id);
}

describe('filtrarChamados', () => {
  describe('um filtro por vez', () => {
    it.each([
      ['status Aberto', { status: 'Aberto' }, ['c1', 'c5']],
      ['status Em andamento', { status: 'Em andamento' }, ['c2']],
      ['status Resolvido', { status: 'Resolvido' }, ['c3']],
      ['status Fechado', { status: 'Fechado' }, ['c4']],
      ['categoria Hardware', { categoria: 'Hardware' }, ['c1', 'c4']],
      ['categoria Rede', { categoria: 'Rede' }, ['c3']],
      ['prioridade Alta', { prioridade: 'Alta' }, ['c2', 'c4']],
      ['prioridade Crítica', { prioridade: 'Crítica' }, ['c3']],
    ])('filtra por %s', (_nome, filtros, idsEsperados) => {
      expect(ids(filtrarChamados(criarLista(), filtros))).toEqual(idsEsperados);
    });
  });

  describe('filtros combinados', () => {
    it.each([
      [
        'categoria e prioridade',
        { categoria: 'Hardware', prioridade: 'Alta' },
        ['c4'],
      ],
      [
        'status e categoria',
        { status: 'Aberto', categoria: 'Software' },
        ['c5'],
      ],
      ['status e prioridade', { status: 'Aberto', prioridade: 'Alta' }, []],
      [
        'os três filtros',
        { status: 'Aberto', categoria: 'Hardware', prioridade: 'Baixa' },
        ['c1'],
      ],
    ])('combina %s (interseção)', (_nome, filtros, idsEsperados) => {
      expect(ids(filtrarChamados(criarLista(), filtros))).toEqual(idsEsperados);
    });
  });

  describe('filtros inativos', () => {
    it.each([
      ['FILTROS_VAZIOS', FILTROS_VAZIOS],
      ['undefined', undefined],
      ['objeto vazio', {}],
      ['status inexistente', { status: 'Inexistente' }],
      ['categoria vazia', { categoria: '' }],
      ['prioridade nula', { prioridade: null }],
    ])('com %s devolve todos na mesma ordem', (_nome, filtros) => {
      expect(ids(filtrarChamados(criarLista(), filtros))).toEqual([
        'c1',
        'c2',
        'c3',
        'c4',
        'c5',
      ]);
    });

    it('ignora o filtro inválido, mas aplica o válido', () => {
      const resultado = filtrarChamados(criarLista(), {
        status: 'Inexistente',
        categoria: 'Rede',
      });
      expect(ids(resultado)).toEqual(['c3']);
    });
  });

  describe('lista e resultado', () => {
    it('lista vazia devolve lista vazia', () => {
      expect(filtrarChamados([], { status: 'Aberto' })).toEqual([]);
    });

    it('devolve uma lista nova, mesmo sem filtros', () => {
      const lista = criarLista();
      const resultado = filtrarChamados(lista, FILTROS_VAZIOS);
      expect(resultado).not.toBe(lista);
      expect(resultado).toEqual(lista);
    });

    it('não altera a lista recebida', () => {
      const lista = criarLista();
      filtrarChamados(lista, { status: 'Aberto' });
      expect(ids(lista)).toEqual(['c1', 'c2', 'c3', 'c4', 'c5']);
    });
  });
});
