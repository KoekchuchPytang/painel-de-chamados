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

  describe('busca por texto', () => {
    // Chamado com título e descrição neutros, para o texto testado ser o único
    // lugar onde o termo pode aparecer. Solicitante, responsável e categoria
    // também são fixos e conhecidos.
    function criarChamadoComTexto(campo, texto) {
      return criarChamadoDeTeste({
        id: 'busca',
        titulo: 'Assunto neutro',
        descricao: 'Detalhe neutro',
        solicitante: 'Zeca',
        responsavel: 'Beto',
        categoria: 'Hardware',
        [campo]: texto,
      });
    }

    describe('ignora caixa e acento nos dois sentidos', () => {
      it.each([
        ['conexao', 'Conexão'],
        ['ÚLTIMO', 'ultimo'],
        ['rede', 'Réde'],
        ['REDE', 'rede'],
        ['rede', 'REDE'],
      ])('termo %j encontra o texto %j', (termo, texto) => {
        const titulo = [criarChamadoComTexto('titulo', texto)];
        const descricao = [criarChamadoComTexto('descricao', texto)];
        expect(ids(filtrarChamados(titulo, {}, termo))).toEqual(['busca']);
        expect(ids(filtrarChamados(descricao, {}, termo))).toEqual(['busca']);
      });
    });

    describe('procura em título e descrição', () => {
      it.each([
        ['título', 'titulo'],
        ['descrição', 'descricao'],
      ])('encontra termo presente só na %s', (_nome, campo) => {
        const lista = [
          criarChamadoComTexto(campo, 'problema na impressora'),
          criarChamadoDeTeste({
            id: 'outro',
            titulo: 'Assunto neutro',
            descricao: 'Detalhe neutro',
          }),
        ];
        expect(ids(filtrarChamados(lista, {}, 'impressora'))).toEqual([
          'busca',
        ]);
      });

      it('encontra parte do texto, não só o texto inteiro', () => {
        const lista = [criarChamadoComTexto('titulo', 'Falha na impressora')];
        expect(ids(filtrarChamados(lista, {}, 'press'))).toEqual(['busca']);
      });

      it('não encontra termo que não está em nenhum campo', () => {
        const lista = [criarChamadoComTexto('titulo', 'Falha na impressora')];
        expect(filtrarChamados(lista, {}, 'monitor')).toEqual([]);
      });
    });

    describe('não procura em outros campos', () => {
      it.each([
        ['solicitante', 'zeca'],
        ['responsável', 'beto'],
        ['categoria', 'hardware'],
        ['id', 'busca'],
        ['status', 'aberto'],
        ['prioridade', 'media'],
      ])('termo presente só em %s não encontra', (_nome, termo) => {
        const lista = [criarChamadoComTexto('titulo', 'Assunto neutro')];
        expect(filtrarChamados(lista, {}, termo)).toEqual([]);
      });
    });

    describe('caracteres especiais valem como texto literal', () => {
      it.each([
        ['.', 'abc', false],
        ['.', 'a.c', true],
        ['*', 'abc', false],
        ['*', 'a*b', true],
        ['(', 'abc', false],
        ['(', 'f(x)', true],
        ['[', 'abc', false],
        ['[', 'lista[0]', true],
        ['\\', 'abc', false],
        ['\\', 'c:\\pasta', true],
        ['a.c', 'abc', false],
        ['a.c', 'a.c', true],
        ['+', 'aab', false],
        ['+', 'a+b', true],
      ])(
        'termo %j em %j: encontra = %s, sem lançar erro',
        (termo, texto, encontra) => {
          const lista = [criarChamadoComTexto('titulo', texto)];
          const resultado = filtrarChamados(lista, {}, termo);
          expect(ids(resultado)).toEqual(encontra ? ['busca'] : []);
        },
      );
    });

    describe('espaços nas pontas do termo são ignorados', () => {
      it.each([
        ['  rede'],
        ['rede  '],
        ['  rede  '],
        ['\trede\n'],
        ['  RÉDE  '],
      ])('termo %j encontra "Problema de rede"', (termo) => {
        const lista = [criarChamadoComTexto('titulo', 'Problema de rede')];
        expect(ids(filtrarChamados(lista, {}, termo))).toEqual(['busca']);
      });

      it('espaço no meio do termo continua valendo', () => {
        const lista = [criarChamadoComTexto('titulo', 'Problema de rede')];
        expect(ids(filtrarChamados(lista, {}, 'de rede'))).toEqual(['busca']);
        expect(filtrarChamados(lista, {}, 'de   rede')).toEqual([]);
      });
    });

    describe('termo inativo não exclui ninguém', () => {
      it.each([
        ['vazio', ''],
        ['só espaços', '   '],
        ['só tabulação', '\t'],
        ['undefined', undefined],
        ['null', null],
        ['número', 5],
      ])('termo %s devolve todos na mesma ordem', (_nome, termo) => {
        expect(ids(filtrarChamados(criarLista(), {}, termo))).toEqual([
          'c1',
          'c2',
          'c3',
          'c4',
          'c5',
        ]);
      });
    });

    describe('busca combinada com os filtros', () => {
      it('aplica filtro e busca ao mesmo tempo (interseção)', () => {
        const lista = [
          criarChamadoDeTeste({
            id: 'a',
            titulo: 'Rede caiu',
            status: 'Aberto',
          }),
          criarChamadoDeTeste({
            id: 'b',
            titulo: 'Rede lenta',
            status: 'Fechado',
          }),
          criarChamadoDeTeste({
            id: 'c',
            titulo: 'Monitor',
            status: 'Aberto',
          }),
        ];
        const resultado = filtrarChamados(lista, { status: 'Aberto' }, 'rede');
        expect(ids(resultado)).toEqual(['a']);
      });
    });

    describe('não altera os chamados recebidos', () => {
      it('mantém título e descrição originais após a busca', () => {
        const lista = [
          criarChamadoComTexto('titulo', 'Conexão'),
          criarChamadoComTexto('descricao', 'ÚLTIMO'),
        ];
        filtrarChamados(lista, {}, 'conexao');
        expect(lista[0].titulo).toBe('Conexão');
        expect(lista[1].descricao).toBe('ÚLTIMO');
      });
    });
  });
});
