// Testes de filtrarChamados. Rodam em Node: o domínio não usa DOM.

import { describe, expect, it } from 'vitest';
import { criarChamadoDeTeste } from '../testes/auxiliares.js';
import { FILTROS_VAZIOS, filtrarChamados } from './filtragem-chamados';
import type { Filtros } from './filtragem-chamados';
import type { Chamado } from './modelo-chamado';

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
function ids(chamados: Chamado[]): Array<string | null> {
  return chamados.map((chamado) => chamado.id);
}

// Lista fixa maior, que cobre os 4 status, as 5 categorias e as 4 prioridades.
// Os títulos têm a palavra "rede" em alguns chamados para testar a busca.
function criarListaCompleta() {
  const linhas = [
    ['l1', 'Hardware', 'Baixa', 'Aberto', 'Rede lenta no setor'],
    ['l2', 'Hardware', 'Alta', 'Aberto', 'Monitor sem imagem'],
    ['l3', 'Software', 'Alta', 'Em andamento', 'Erro ao abrir planilha'],
    ['l4', 'Software', 'Média', 'Aberto', 'Rede corporativa instável'],
    ['l5', 'Rede', 'Crítica', 'Em andamento', 'Rede fora do ar'],
    ['l6', 'Rede', 'Baixa', 'Resolvido', 'Cabo de rede solto'],
    ['l7', 'Acesso', 'Média', 'Aberto', 'Senha expirada'],
    ['l8', 'Acesso', 'Alta', 'Fechado', 'Acesso à rede VPN'],
    ['l9', 'Outros', 'Baixa', 'Fechado', 'Pedido de cadeira'],
    ['l10', 'Outros', 'Crítica', 'Resolvido', 'Queda de energia'],
    ['l11', 'Hardware', 'Alta', 'Em andamento', 'Impressora travando'],
    ['l12', 'Software', 'Alta', 'Aberto', 'Atualização da rede interna'],
  ];
  return linhas.map(([id, categoria, prioridade, status, titulo]) =>
    criarChamadoDeTeste({
      id,
      categoria,
      prioridade,
      status,
      titulo,
    } as Partial<Chamado>),
  );
}

// Devolve todas as ordens possíveis de uma lista de chaves (ex.: [a, b] vira
// [[a, b], [b, a]]). É determinístico: não há sorteio.
function permutacoes(chaves: string[]): string[][] {
  if (chaves.length <= 1) return [chaves];
  return chaves.flatMap((chave, indice) => {
    const restantes = chaves.filter((_, i) => i !== indice);
    return permutacoes(restantes).map((resto) => [chave, ...resto]);
  });
}

// Aplica os filtros um de cada vez, na ordem das chaves informada.
function aplicarEmSequencia(
  lista: Chamado[],
  filtros: Record<string, string>,
  ordemDasChaves: string[],
): Chamado[] {
  return ordemDasChaves.reduce(
    (atual, chave) => filtrarChamados(atual, { [chave]: filtros[chave] }),
    lista,
  );
}

// Interseção calculada "por fora": só entra quem aparece no resultado de
// cada filtro aplicado sozinho. Mantém a ordem da lista original.
function intersecaoDosFiltrosIndividuais(
  lista: Chamado[],
  filtros: Record<string, string>,
) {
  const resultados = Object.keys(filtros).map((chave) =>
    ids(filtrarChamados(lista, { [chave]: filtros[chave] })),
  );
  return ids(lista).filter((id) =>
    resultados.every((resultado) => resultado.includes(id)),
  );
}

// Combinações fixas de filtros. As colunas são: nome, filtros, ids esperados
// só com os filtros e ids esperados com os filtros mais a busca "rede".
const COMBINACOES_DE_FILTROS: Array<
  [string, Record<string, string>, string[], string[]]
> = [
  [
    'só status',
    { status: 'Aberto' },
    ['l1', 'l2', 'l4', 'l7', 'l12'],
    ['l1', 'l4', 'l12'],
  ],
  ['só categoria', { categoria: 'Hardware' }, ['l1', 'l2', 'l11'], ['l1']],
  [
    'só prioridade',
    { prioridade: 'Alta' },
    ['l2', 'l3', 'l8', 'l11', 'l12'],
    ['l8', 'l12'],
  ],
  [
    'status e categoria',
    { status: 'Aberto', categoria: 'Hardware' },
    ['l1', 'l2'],
    ['l1'],
  ],
  [
    'status e prioridade',
    { status: 'Aberto', prioridade: 'Alta' },
    ['l2', 'l12'],
    ['l12'],
  ],
  [
    'categoria e prioridade',
    { categoria: 'Hardware', prioridade: 'Alta' },
    ['l2', 'l11'],
    [],
  ],
  [
    'os três (resultado com um chamado)',
    { status: 'Aberto', categoria: 'Hardware', prioridade: 'Alta' },
    ['l2'],
    [],
  ],
  [
    'os três (outro resultado)',
    { status: 'Em andamento', categoria: 'Software', prioridade: 'Alta' },
    ['l3'],
    [],
  ],
  ['par sem interseção', { status: 'Fechado', categoria: 'Hardware' }, [], []],
];

describe('filtrarChamados', () => {
  describe('Property 7: filtros combinados', () => {
    it.each(COMBINACOES_DE_FILTROS)(
      'com %s devolve a interseção dos filtros individuais, na ordem recebida',
      (_nome, filtros, idsEsperados) => {
        const lista = criarListaCompleta();
        const resultado = ids(filtrarChamados(lista, filtros));
        expect(resultado).toEqual(idsEsperados);
        expect(resultado).toEqual(
          intersecaoDosFiltrosIndividuais(lista, filtros),
        );
      },
    );

    it.each(COMBINACOES_DE_FILTROS)(
      'com %s, aplicar os filtros em sequência em qualquer ordem dá o mesmo resultado',
      (_nome, filtros, idsEsperados) => {
        const lista = criarListaCompleta();
        const resultados = permutacoes(Object.keys(filtros)).map((ordem) =>
          ids(aplicarEmSequencia(lista, filtros, ordem)),
        );
        // Cada ordem deve dar o resultado da aplicação conjunta.
        expect(resultados).toEqual(resultados.map(() => idsEsperados));
      },
    );

    it.each(COMBINACOES_DE_FILTROS)(
      'com %s e busca, devolve a interseção dos filtros com a busca, em qualquer ordem',
      (_nome, filtros, _idsSoFiltros, idsComBusca) => {
        const lista = criarListaCompleta();
        const termo = '  REDE ';
        const soFiltros = ids(filtrarChamados(lista, filtros));
        const soBusca = ids(filtrarChamados(lista, {}, termo));
        const interseccao = ids(lista).filter(
          (id) => soFiltros.includes(id) && soBusca.includes(id),
        );

        // Tudo junto, filtros primeiro e busca depois, e busca primeiro.
        const junto = ids(filtrarChamados(lista, filtros, termo));
        const filtrosDepoisBusca = ids(
          filtrarChamados(filtrarChamados(lista, filtros), {}, termo),
        );
        const buscaDepoisFiltros = ids(
          filtrarChamados(filtrarChamados(lista, {}, termo), filtros),
        );

        expect(junto).toEqual(idsComBusca);
        expect(junto).toEqual(interseccao);
        expect(filtrosDepoisBusca).toEqual(idsComBusca);
        expect(buscaDepoisFiltros).toEqual(idsComBusca);
      },
    );
  });

  describe('Property 8: filtro ou busca inativos não excluem ninguém', () => {
    // Listas fixas de entradas inativas. O cruzamento é montado aqui fora,
    // para o it.each receber um caso por combinação (sem laço dentro do it).
    const FILTROS_INATIVOS: Array<[string, unknown]> = [
      ['FILTROS_VAZIOS', FILTROS_VAZIOS],
      ['undefined', undefined],
      ['{}', {}],
      ['status inexistente', { status: 'Inexistente' }],
      ['categoria vazia', { categoria: '' }],
      ['prioridade nula', { prioridade: null }],
    ];
    const TERMOS_INATIVOS: Array<[string, unknown]> = [
      ['vazio', ''],
      ['só espaços', '   '],
      ['tabulação', '\t'],
      ['undefined', undefined],
    ];
    const COMBINACOES_INATIVAS = FILTROS_INATIVOS.flatMap(
      ([nomeFiltros, filtros]) =>
        TERMOS_INATIVOS.map(
          ([nomeTermo, termo]): [string, unknown, string, unknown] => [
            nomeFiltros,
            filtros,
            nomeTermo,
            termo,
          ],
        ),
    );

    it.each(COMBINACOES_INATIVAS)(
      'filtros %s e termo %s devolvem todos, na mesma ordem, em lista nova',
      (_nomeFiltros, filtros, _nomeTermo, termo) => {
        const lista = criarListaCompleta();
        const resultado = filtrarChamados(
          lista,
          filtros as Partial<Filtros>,
          termo as string,
        );

        expect(ids(resultado)).toEqual(ids(lista));
        expect(resultado).not.toBe(lista);
      },
    );

    it.each(COMBINACOES_INATIVAS)(
      'filtros %s e termo %s em lista vazia devolvem lista vazia',
      (_nomeFiltros, filtros, _nomeTermo, termo) => {
        expect(
          filtrarChamados([], filtros as Partial<Filtros>, termo as string),
        ).toEqual([]);
      },
    );
  });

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
    it.each<[string, unknown]>([
      ['FILTROS_VAZIOS', FILTROS_VAZIOS],
      ['undefined', undefined],
      ['objeto vazio', {}],
      ['status inexistente', { status: 'Inexistente' }],
      ['categoria vazia', { categoria: '' }],
      ['prioridade nula', { prioridade: null }],
    ])('com %s devolve todos na mesma ordem', (_nome, filtros) => {
      expect(
        ids(filtrarChamados(criarLista(), filtros as Partial<Filtros>)),
      ).toEqual(['c1', 'c2', 'c3', 'c4', 'c5']);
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
    function criarChamadoComTexto(campo: string, texto: string) {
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
      it.each<[string, unknown]>([
        ['vazio', ''],
        ['só espaços', '   '],
        ['só tabulação', '\t'],
        ['undefined', undefined],
        ['null', null],
        ['número', 5],
      ])('termo %s devolve todos na mesma ordem', (_nome, termo) => {
        expect(ids(filtrarChamados(criarLista(), {}, termo as string))).toEqual(
          ['c1', 'c2', 'c3', 'c4', 'c5'],
        );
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

// Property 11: filtrarChamados é pura (não altera a entrada, devolve lista nova
// e dá o mesmo resultado em chamadas repetidas).

// Congela o objeto e tudo que há dentro dele. Em módulo ES (modo estrito),
// qualquer tentativa de alterar um objeto congelado lança erro.
function congelarProfundo(valor: unknown): unknown {
  if (valor !== null && typeof valor === 'object' && !Object.isFrozen(valor)) {
    Object.freeze(valor);
    // Date guarda o tempo internamente: congelar o objeto não impede setTime,
    // por isso a cópia estruturada abaixo também é comparada.
    Object.values(valor).forEach(congelarProfundo);
  }
  return valor;
}

// Casos fixos: [descrição, função que monta a lista, filtros, termo de busca].
const casosDePurezaDaFiltragem: Array<
  [string, () => Chamado[], Partial<Filtros>, string]
> = [
  [
    'filtros e busca ativos',
    () => [
      criarChamadoDeTeste({
        id: 'p1',
        titulo: 'Rede caiu',
        categoria: 'Rede',
        prioridade: 'Alta',
        status: 'Aberto',
      }),
      criarChamadoDeTeste({
        id: 'p2',
        titulo: 'Rede lenta',
        categoria: 'Rede',
        prioridade: 'Baixa',
        status: 'Aberto',
      }),
      criarChamadoDeTeste({
        id: 'p3',
        titulo: 'Impressora',
        categoria: 'Hardware',
        prioridade: 'Alta',
        status: 'Em andamento',
      }),
    ],
    { status: 'Aberto', categoria: 'Rede', prioridade: 'Alta' },
    'REDE',
  ],
  [
    'sem filtros e sem busca',
    () => [
      criarChamadoDeTeste({ id: 'p1' }),
      criarChamadoDeTeste({ id: 'p2', categoria: 'Software' }),
    ],
    { status: '', categoria: '', prioridade: '' },
    '',
  ],
  ['lista vazia', () => [], { status: 'Aberto' }, 'qualquer'],
];

describe('filtrarChamados é pura (Property 11)', () => {
  it.each(casosDePurezaDaFiltragem)(
    'não altera lista, chamados nem filtros: %s',
    (_descricao, montarLista, filtros, termo) => {
      const lista = montarLista();
      // Cópias profundas tiradas ANTES da chamada.
      const listaAntes = structuredClone(lista);
      const filtrosAntes = structuredClone(filtros);

      // Entrada congelada: se a função tentar alterar algo, o teste quebra.
      congelarProfundo(lista);
      congelarProfundo(filtros);
      filtrarChamados(lista, filtros, termo);

      expect(lista).toEqual(listaAntes);
      expect(filtros).toEqual(filtrosAntes);
    },
  );

  it.each(casosDePurezaDaFiltragem)(
    'devolve uma lista diferente por identidade: %s',
    (_descricao, montarLista, filtros, termo) => {
      const lista = montarLista();
      const resultado = filtrarChamados(lista, filtros, termo);
      expect(resultado).not.toBe(lista);
    },
  );

  it.each(casosDePurezaDaFiltragem)(
    'duas chamadas com as mesmas entradas dão resultados iguais: %s',
    (_descricao, montarLista, filtros, termo) => {
      const lista = montarLista();
      const primeiro = filtrarChamados(lista, filtros, termo);
      const segundo = filtrarChamados(lista, filtros, termo);
      expect(segundo).toEqual(primeiro);
      // Cada chamada devolve uma lista própria.
      expect(segundo).not.toBe(primeiro);
    },
  );
});
