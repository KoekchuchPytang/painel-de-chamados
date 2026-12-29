// Testes de ordenarChamados (Property 10). Rodam em Node: o domínio não usa DOM.
// As listas são fixas (sem aleatoriedade) e cada caso é uma linha do it.each.

import { describe, expect, it } from 'vitest';
import { criarChamadoDeTeste } from '../testes/auxiliares.js';
import type { Chamado } from './modelo-chamado';
import { Ordenacao, ordenarChamados } from './ordenacao-chamados';
import type { OrdenacaoPorData } from './ordenacao-chamados';

const ANTIGO = Ordenacao.MAIS_ANTIGO_PRIMEIRO;
const RECENTE = Ordenacao.MAIS_RECENTE_PRIMEIRO;

// Atalho: monta um chamado só com id, prioridade e data de criação.
function chamado(
  id: string,
  prioridade: unknown,
  criacao: string,
  extras: Record<string, unknown> = {},
): Chamado {
  // O cast permite prioridade e dados fora do tipo (casos inválidos de propósito).
  return criarChamadoDeTeste({
    id,
    prioridade,
    dataCriacao: new Date(criacao),
    ...extras,
  } as Partial<Chamado>);
}

// Pega só os ids, para comparar a ordem de forma legível.
function ids(lista: Chamado[]): Array<string | null> {
  return lista.map((item) => item.id);
}

// Lista com todas as prioridades misturadas e vários Críticos (datas distintas).
function listaMisturada() {
  return [
    chamado('baixa', 'Baixa', '2025-01-01T00:00:00Z'),
    chamado('critica-marco', 'Crítica', '2025-03-01T00:00:00Z'),
    chamado('alta', 'Alta', '2025-02-01T00:00:00Z'),
    chamado('critica-janeiro', 'Crítica', '2025-01-15T00:00:00Z'),
    chamado('media', 'Média', '2025-01-10T00:00:00Z'),
    chamado('critica-abril', 'Crítica', '2025-04-01T00:00:00Z'),
  ];
}

describe('ordenarChamados: prioridade antes da data e data dentro da prioridade', () => {
  it.each([
    [
      'mais antigo primeiro',
      ANTIGO,
      [
        'critica-janeiro',
        'critica-marco',
        'critica-abril',
        'alta',
        'media',
        'baixa',
      ],
    ],
    [
      'mais recente primeiro',
      RECENTE,
      [
        'critica-abril',
        'critica-marco',
        'critica-janeiro',
        'alta',
        'media',
        'baixa',
      ],
    ],
  ])(
    'Crítica fica no topo e a data ordena dentro da prioridade (%s)',
    (_nome, ordenacao, esperado) => {
      expect(ids(ordenarChamados(listaMisturada(), ordenacao))).toEqual(
        esperado,
      );
    },
  );

  it.each<[string, unknown]>([
    ['mais antigo primeiro', ANTIGO],
    ['mais recente primeiro', RECENTE],
    ['ordenação desconhecida', 'invalida'],
    ['ordenação ausente', undefined],
  ])(
    'um Crítico recente vem antes de uma Baixa antiga (%s)',
    (_nome, ordenacao) => {
      const lista = [
        chamado('baixa-antiga', 'Baixa', '2020-01-01T00:00:00Z'),
        chamado('critica-recente', 'Crítica', '2030-01-01T00:00:00Z'),
      ];
      expect(
        ids(ordenarChamados(lista, ordenacao as OrdenacaoPorData)),
      ).toEqual(['critica-recente', 'baixa-antiga']);
    },
  );

  it.each([
    ['mais antigo primeiro', ANTIGO, ['b', 'a']],
    ['mais recente primeiro', RECENTE, ['a', 'b']],
  ])(
    'mesma prioridade: a data decide a ordem (%s)',
    (_nome, ordenacao, esperado) => {
      const lista = [
        chamado('a', 'Alta', '2025-05-02T00:00:00Z'),
        chamado('b', 'Alta', '2025-05-01T00:00:00Z'),
      ];
      expect(ids(ordenarChamados(lista, ordenacao))).toEqual(esperado);
    },
  );
});

describe('ordenarChamados: dataCriacao e não dataAtualizacao', () => {
  it.each([
    ['mais antigo primeiro', ANTIGO, ['criado-antes', 'criado-depois']],
    ['mais recente primeiro', RECENTE, ['criado-depois', 'criado-antes']],
  ])(
    'ignora dataAtualizacao, mesmo quando ela contradiz a criação (%s)',
    (_nome, ordenacao, esperado) => {
      const lista = [
        // Criado depois, mas atualizado antes.
        chamado('criado-depois', 'Média', '2025-02-01T00:00:00Z', {
          dataAtualizacao: new Date('2025-01-01T00:00:00Z'),
        }),
        // Criado antes, mas atualizado depois.
        chamado('criado-antes', 'Média', '2025-01-01T00:00:00Z', {
          dataAtualizacao: new Date('2025-12-01T00:00:00Z'),
        }),
      ];
      expect(ids(ordenarChamados(lista, ordenacao))).toEqual(esperado);
    },
  );

  it.each([
    ['mais antigo primeiro', ANTIGO, ['a-0ms', 'b-1ms', 'c-2ms']],
    ['mais recente primeiro', RECENTE, ['c-2ms', 'b-1ms', 'a-0ms']],
  ])(
    'datas que diferem só em milissegundos são ordenadas (%s)',
    (_nome, ordenacao, esperado) => {
      const lista = [
        chamado('b-1ms', 'Alta', '2025-01-01T00:00:00.001Z'),
        chamado('c-2ms', 'Alta', '2025-01-01T00:00:00.002Z'),
        chamado('a-0ms', 'Alta', '2025-01-01T00:00:00.000Z'),
      ];
      expect(ids(ordenarChamados(lista, ordenacao))).toEqual(esperado);
    },
  );
});

describe('ordenarChamados: empates mantêm a ordem recebida', () => {
  it.each<[string, unknown]>([
    ['mais antigo primeiro', ANTIGO],
    ['mais recente primeiro', RECENTE],
    ['ordenação desconhecida', 'invalida'],
    ['ordenação ausente', undefined],
  ])(
    'mesma prioridade e mesma data: ordem original preservada (%s)',
    (_nome, ordenacao) => {
      const lista = [
        chamado('t3', 'Alta', '2025-01-01T00:00:00Z'),
        chamado('t1', 'Alta', '2025-01-01T00:00:00Z'),
        chamado('t2', 'Alta', '2025-01-01T00:00:00Z'),
      ];
      expect(
        ids(ordenarChamados(lista, ordenacao as OrdenacaoPorData)),
      ).toEqual(['t3', 't1', 't2']);
    },
  );

  it.each([
    ['mais antigo primeiro', ANTIGO],
    ['mais recente primeiro', RECENTE],
  ])(
    'empate dentro de um grupo não bagunça os vizinhos (%s)',
    (_nome, ordenacao) => {
      const lista = [
        chamado('empate-2', 'Alta', '2025-01-05T00:00:00Z'),
        chamado('baixa', 'Baixa', '2025-01-01T00:00:00Z'),
        chamado('empate-1', 'Alta', '2025-01-05T00:00:00Z'),
      ];
      expect(ids(ordenarChamados(lista, ordenacao))).toEqual([
        'empate-2',
        'empate-1',
        'baixa',
      ]);
    },
  );
});

describe('ordenarChamados: prioridade desconhecida e data inválida ficam no fim', () => {
  it.each([
    ['mais antigo primeiro', ANTIGO],
    ['mais recente primeiro', RECENTE],
  ])(
    'prioridade fora de PRIORIDADES vem depois da Baixa, mesmo sendo mais antiga (%s)',
    (_nome, ordenacao) => {
      const lista = [
        chamado('desconhecida', 'Urgente', '2000-01-01T00:00:00Z'),
        chamado('sem-prioridade', undefined, '2000-01-01T00:00:00Z'),
        chamado('baixa', 'Baixa', '2030-01-01T00:00:00Z'),
        chamado('critica', 'Crítica', '2030-01-01T00:00:00Z'),
      ];
      expect(ids(ordenarChamados(lista, ordenacao))).toEqual([
        'critica',
        'baixa',
        'desconhecida',
        'sem-prioridade',
      ]);
    },
  );

  it.each([
    ['mais antigo primeiro', ANTIGO, ['velha', 'nova']],
    ['mais recente primeiro', RECENTE, ['nova', 'velha']],
  ])(
    'prioridades desconhecidas também se ordenam pela data entre si (%s)',
    (_nome, ordenacao, esperado) => {
      const lista = [
        chamado('nova', 'Urgente', '2025-02-01T00:00:00Z'),
        chamado('velha', 'Urgente', '2025-01-01T00:00:00Z'),
      ];
      expect(ids(ordenarChamados(lista, ordenacao))).toEqual(esperado);
    },
  );

  it.each([
    ['mais antigo primeiro', ANTIGO, ['valida-1', 'valida-2']],
    ['mais recente primeiro', RECENTE, ['valida-2', 'valida-1']],
  ])(
    'data inválida (Date inválido) vem depois das válidas da mesma prioridade (%s)',
    (_nome, ordenacao, esperadoValidas) => {
      const lista = [
        chamado('invalida', 'Alta', 'texto que não é data'),
        chamado('valida-2', 'Alta', '2025-02-01T00:00:00Z'),
        chamado('valida-1', 'Alta', '2025-01-01T00:00:00Z'),
      ];
      expect(ids(ordenarChamados(lista, ordenacao))).toEqual([
        ...esperadoValidas,
        'invalida',
      ]);
    },
  );

  it.each([
    ['texto inválido', 'não é data'],
    ['undefined', undefined],
    ['null', null],
    ['número', 1700000000000],
  ])(
    'dataCriacao inválida (%s) fica depois da válida, nas duas ordenações',
    (_nome, dataInvalida) => {
      const lista = [
        criarChamadoDeTeste({
          id: 'invalida',
          prioridade: 'Alta',
          dataCriacao: dataInvalida as unknown as Date,
        }),
        chamado('valida', 'Alta', '2025-01-01T00:00:00Z'),
      ];
      expect(ids(ordenarChamados(lista, ANTIGO))).toEqual([
        'valida',
        'invalida',
      ]);
      expect(ids(ordenarChamados(lista, RECENTE))).toEqual([
        'valida',
        'invalida',
      ]);
    },
  );

  it.each([
    ['mais antigo primeiro', ANTIGO],
    ['mais recente primeiro', RECENTE],
  ])(
    'a prioridade ainda vale mais que a data inválida (%s)',
    (_nome, ordenacao) => {
      const lista = [
        chamado('media-valida', 'Média', '2025-01-01T00:00:00Z'),
        chamado('alta-invalida', 'Alta', 'lixo'),
      ];
      expect(ids(ordenarChamados(lista, ordenacao))).toEqual([
        'alta-invalida',
        'media-valida',
      ]);
    },
  );

  it.each([
    ['mais antigo primeiro', ANTIGO],
    ['mais recente primeiro', RECENTE],
  ])(
    'duas datas inválidas empatam e mantêm a ordem recebida (%s)',
    (_nome, ordenacao) => {
      const lista = [
        chamado('inv-2', 'Alta', 'lixo'),
        chamado('inv-1', 'Alta', 'outro lixo'),
      ];
      expect(ids(ordenarChamados(lista, ordenacao))).toEqual([
        'inv-2',
        'inv-1',
      ]);
    },
  );
});

describe('ordenarChamados: ordenação ausente ou desconhecida', () => {
  it.each<[string, unknown]>([
    ['undefined', undefined],
    ['texto desconhecido', 'invalida'],
    ['texto vazio', ''],
    ['null', null],
    ['número', 42],
  ])('%s usa mais antigo primeiro, sem lançar erro', (_nome, ordenacao) => {
    const resultado = ordenarChamados(
      listaMisturada(),
      ordenacao as OrdenacaoPorData,
    );
    expect(ids(resultado)).toEqual(
      ids(ordenarChamados(listaMisturada(), ANTIGO)),
    );
    // Garante que o esperado não é o inverso (o teste falha se o padrão virar "recente").
    expect(ids(resultado)[0]).toBe('critica-janeiro');
  });

  it('sem o segundo argumento usa mais antigo primeiro', () => {
    expect(ids(ordenarChamados(listaMisturada()))[0]).toBe('critica-janeiro');
  });
});

describe('ordenarChamados: listas pequenas', () => {
  it.each<[string, unknown]>([
    ['mais antigo primeiro', ANTIGO],
    ['mais recente primeiro', RECENTE],
    ['ordenação desconhecida', 'invalida'],
    ['ordenação ausente', undefined],
  ])('lista vazia devolve lista vazia nova (%s)', (_nome, ordenacao) => {
    const entrada: Chamado[] = [];
    const resultado = ordenarChamados(entrada, ordenacao as OrdenacaoPorData);
    expect(resultado).toEqual([]);
    expect(resultado).not.toBe(entrada);
  });

  it.each<[string, unknown]>([
    ['mais antigo primeiro', ANTIGO],
    ['mais recente primeiro', RECENTE],
    ['ordenação desconhecida', 'invalida'],
    ['ordenação ausente', undefined],
  ])('um elemento devolve esse elemento (%s)', (_nome, ordenacao) => {
    const unico = chamado('unico', 'Alta', '2025-01-01T00:00:00Z');
    const resultado = ordenarChamados([unico], ordenacao as OrdenacaoPorData);
    expect(resultado).toEqual([unico]);
    expect(resultado[0]).toBe(unico);
  });
});

describe('ordenarChamados: pureza, integridade e idempotência', () => {
  it.each<[string, unknown]>([
    ['mais antigo primeiro', ANTIGO],
    ['mais recente primeiro', RECENTE],
    ['ordenação desconhecida', 'invalida'],
    ['ordenação ausente', undefined],
  ])(
    'não altera a lista recebida e devolve uma lista nova (%s)',
    (_nome, ordenacao) => {
      const entrada = listaMisturada();
      const idsAntes = ids(entrada);

      const resultado = ordenarChamados(entrada, ordenacao as OrdenacaoPorData);

      expect(resultado).not.toBe(entrada);
      expect(ids(entrada)).toEqual(idsAntes);
    },
  );

  it.each([
    ['mais antigo primeiro', ANTIGO],
    ['mais recente primeiro', RECENTE],
  ])(
    'reaproveita os mesmos objetos, sem copiar os chamados (%s)',
    (_nome, ordenacao) => {
      const entrada = listaMisturada();
      const resultado = ordenarChamados(entrada, ordenacao);
      // O primeiro do resultado é exatamente um dos objetos da entrada.
      expect(entrada).toContain(resultado[0]);
    },
  );

  it.each<[string, unknown]>([
    ['mais antigo primeiro', ANTIGO],
    ['mais recente primeiro', RECENTE],
    ['ordenação desconhecida', 'invalida'],
    ['ordenação ausente', undefined],
  ])(
    'devolve os mesmos ids, sem omitir nem duplicar (%s)',
    (_nome, ordenacao) => {
      const entrada = [
        ...listaMisturada(),
        chamado('prioridade-ruim', 'Urgente', '2025-01-01T00:00:00Z'),
        chamado('data-ruim', 'Alta', 'lixo'),
      ];
      const resultado = ordenarChamados(entrada, ordenacao as OrdenacaoPorData);
      expect(resultado).toHaveLength(entrada.length);
      expect([...ids(resultado)].sort()).toEqual([...ids(entrada)].sort());
    },
  );

  it.each<[string, unknown]>([
    ['mais antigo primeiro', ANTIGO],
    ['mais recente primeiro', RECENTE],
    ['ordenação desconhecida', 'invalida'],
    ['ordenação ausente', undefined],
  ])('ordenar de novo não muda o resultado (%s)', (_nome, ordenacao) => {
    const entrada = [
      ...listaMisturada(),
      chamado('prioridade-ruim', 'Urgente', '2025-01-01T00:00:00Z'),
      chamado('data-ruim', 'Alta', 'lixo'),
      chamado('empate-1', 'Média', '2025-01-10T00:00:00Z'),
    ];
    const uma = ordenarChamados(entrada, ordenacao as OrdenacaoPorData);
    const duas = ordenarChamados(uma, ordenacao as OrdenacaoPorData);
    expect(ids(duas)).toEqual(ids(uma));
  });
});

// Property 11: ordenarChamados é pura (não altera a entrada, devolve lista nova
// e dá o mesmo resultado em chamadas repetidas).

// Congela o objeto e tudo que há dentro dele. Em módulo ES (modo estrito),
// qualquer tentativa de alterar um objeto congelado lança erro.
function congelarProfundo(valor: unknown): unknown {
  if (valor !== null && typeof valor === 'object' && !Object.isFrozen(valor)) {
    Object.freeze(valor);
    Object.values(valor).forEach(congelarProfundo);
  }
  return valor;
}

// Casos fixos: [descrição, função que monta a lista, ordenação].
// A lista começa fora de ordem, então ordenar de verdade mudaria a posição dos itens.
const casosDePurezaDaOrdenacao: Array<
  [string, () => Chamado[], OrdenacaoPorData]
> = [
  [
    'mais antigo primeiro',
    () => [
      chamado('o1', 'Baixa', '2025-03-03T10:00:00Z'),
      chamado('o2', 'Crítica', '2025-03-02T10:00:00Z'),
      chamado('o3', 'Crítica', '2025-03-01T10:00:00Z'),
    ],
    ANTIGO,
  ],
  [
    'mais recente primeiro',
    () => [
      chamado('o1', 'Média', '2025-03-01T10:00:00Z'),
      chamado('o2', 'Alta', '2025-03-02T10:00:00Z'),
      chamado('o3', 'Alta', '2025-03-03T10:00:00Z'),
    ],
    RECENTE,
  ],
  ['lista vazia', () => [], ANTIGO],
];

describe('ordenarChamados é pura (Property 11)', () => {
  it.each(casosDePurezaDaOrdenacao)(
    'não altera a lista nem os chamados: %s',
    (_descricao, montarLista, ordenacao) => {
      const lista = montarLista();
      // Cópia profunda tirada ANTES da chamada.
      const listaAntes = structuredClone(lista);

      // Entrada congelada: sort direto na lista recebida lançaria erro.
      congelarProfundo(lista);
      ordenarChamados(lista, ordenacao as OrdenacaoPorData);

      expect(lista).toEqual(listaAntes);
    },
  );

  it.each(casosDePurezaDaOrdenacao)(
    'devolve uma lista diferente por identidade: %s',
    (_descricao, montarLista, ordenacao) => {
      const lista = montarLista();
      const resultado = ordenarChamados(lista, ordenacao as OrdenacaoPorData);
      expect(resultado).not.toBe(lista);
    },
  );

  it.each(casosDePurezaDaOrdenacao)(
    'duas chamadas com as mesmas entradas dão resultados iguais: %s',
    (_descricao, montarLista, ordenacao) => {
      const lista = montarLista();
      const primeiro = ordenarChamados(lista, ordenacao as OrdenacaoPorData);
      const segundo = ordenarChamados(lista, ordenacao as OrdenacaoPorData);
      expect(segundo).toEqual(primeiro);
      expect(segundo).not.toBe(primeiro);
    },
  );
});
