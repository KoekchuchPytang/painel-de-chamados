import { describe, it, expect } from 'vitest';
import {
  validarChamado,
  validarTitulo,
  validarDescricao,
  validarCategoria,
  validarPrioridade,
  validarSolicitante,
} from './validacao-chamado';
import { CATEGORIAS, PRIORIDADES } from './constantes';
import type { DadosNovoChamado } from './modelo-chamado';

const dadosValidos: DadosNovoChamado = {
  titulo: 'Impressora parada',
  descricao: 'A impressora do 2º andar não liga.',
  categoria: 'Hardware',
  prioridade: 'Média',
  solicitante: 'Ana',
};

describe('validarTitulo', () => {
  it('aceita título com 5 caracteres após trim', () => {
    expect(validarTitulo('  abcde  ')).toBeNull();
  });

  it('recusa título com 4 caracteres após trim', () => {
    const erro = validarTitulo('  abcd  ');
    expect(erro!.campo).toBe('titulo');
    expect(erro!.mensagem).toMatch(/no mínimo 5/);
  });

  it('recusa título ausente, vazio, só com espaços ou que não é texto', () => {
    for (const valor of [undefined, null, '', '     ', 12345]) {
      expect(validarTitulo(valor)?.campo).toBe('titulo');
    }
  });
});

describe('validarDescricao', () => {
  it('aceita descrição com conteúdo', () => {
    expect(validarDescricao('  algo  ')).toBeNull();
  });

  it('recusa descrição só com tabs e quebras de linha', () => {
    const erro = validarDescricao('\t\t\n \r\n\t');
    expect(erro!.campo).toBe('descricao');
    expect(erro!.mensagem).toMatch(/obrigatória/);
  });

  it('recusa descrição ausente ou que não é texto', () => {
    for (const valor of [undefined, null, '', 42, {}]) {
      expect(validarDescricao(valor)?.campo).toBe('descricao');
    }
  });
});

describe('validarCategoria', () => {
  it('aceita todas as categorias exatas', () => {
    for (const valor of ['Hardware', 'Software', 'Rede', 'Acesso', 'Outros']) {
      expect(validarCategoria(valor)).toBeNull();
    }
  });

  it('recusa categoria com caixa diferente, espaços ou valor desconhecido', () => {
    for (const valor of [
      'hardware',
      'HARDWARE',
      ' Rede',
      'Redes',
      '',
      undefined,
      null,
      1,
    ]) {
      expect(validarCategoria(valor)?.campo).toBe('categoria');
    }
  });
});

describe('validarPrioridade', () => {
  it('aceita todas as prioridades exatas', () => {
    for (const valor of ['Baixa', 'Média', 'Alta', 'Crítica']) {
      expect(validarPrioridade(valor)).toBeNull();
    }
  });

  it('recusa prioridade sem acento, com caixa diferente ou desconhecida', () => {
    for (const valor of [
      'Media',
      'média',
      'CRÍTICA',
      'Critica',
      'Urgente',
      '',
      undefined,
      null,
    ]) {
      expect(validarPrioridade(valor)?.campo).toBe('prioridade');
    }
  });
});

describe('validarSolicitante', () => {
  it('aceita solicitante com ao menos 1 caractere após trim', () => {
    expect(validarSolicitante(' A ')).toBeNull();
  });

  it('recusa solicitante só com espaços', () => {
    const erro = validarSolicitante('     ');
    expect(erro!.campo).toBe('solicitante');
    expect(erro!.mensagem).toMatch(/obrigatório/);
  });

  it('recusa solicitante ausente, vazio ou que não é texto', () => {
    for (const valor of [undefined, null, '', 7]) {
      expect(validarSolicitante(valor)?.campo).toBe('solicitante');
    }
  });
});

describe('validarChamado', () => {
  it('devolve lista vazia para dados válidos', () => {
    expect(validarChamado(dadosValidos)).toEqual([]);
  });

  it('devolve um erro por campo quando vários campos são inválidos', () => {
    const erros = validarChamado({
      titulo: 'abcd',
      descricao: '\t\n',
      categoria: 'hardware',
      prioridade: 'Media',
      solicitante: '   ',
    } as unknown as DadosNovoChamado);
    expect(erros.map((e) => e.campo)).toEqual([
      'titulo',
      'descricao',
      'categoria',
      'prioridade',
      'solicitante',
    ]);
  });

  it('não repete erro e mantém só os campos inválidos', () => {
    const erros = validarChamado({
      ...dadosValidos,
      titulo: 'abc',
      solicitante: '',
    });
    expect(erros.map((e) => e.campo)).toEqual(['titulo', 'solicitante']);
  });

  it('trata dados ausentes como objeto sem campos, sem lançar exceção', () => {
    expect(
      validarChamado(undefined as unknown as DadosNovoChamado),
    ).toHaveLength(5);
    expect(validarChamado(null as unknown as DadosNovoChamado)).toHaveLength(5);
  });

  it('não altera o objeto recebido', () => {
    const entrada = { ...dadosValidos, titulo: 'abc' };
    const copia = { ...entrada };
    validarChamado(entrada);
    expect(entrada).toEqual(copia);
  });
});

// Casos determinísticos para a Property 3 (sem aleatoriedade): produto de listas fixas.
const PREENCHIMENTOS = ['', ' ', '   ', '\t', '\n', ' \t\r\n '];
const LETRAS = 'abcdefghijklmnopqrstuvwxyz';

/** Monta texto de `tamanho` letras, determinístico a partir do tamanho. */
function textoComTamanho(tamanho: number): string {
  let texto = '';
  for (let i = 0; i < tamanho; i += 1)
    texto += LETRAS[(i * 7 + tamanho) % LETRAS.length];
  return texto;
}

const titulosValidos: string[] = [];
for (const tamanho of [5, 6, 7, 10, 20, 50, 100, 255]) {
  for (const esquerda of PREENCHIMENTOS) {
    for (const direita of ['', '  ', '\n']) {
      titulosValidos.push(esquerda + textoComTamanho(tamanho) + direita);
    }
  }
}

const titulosInvalidos: unknown[] = [];
// Textos com 0 a 4 caracteres úteis, com e sem espaços nas pontas.
for (const tamanho of [0, 1, 2, 3, 4]) {
  for (const esquerda of PREENCHIMENTOS) {
    for (const direita of ['', '   ']) {
      titulosInvalidos.push(esquerda + textoComTamanho(tamanho) + direita);
    }
  }
}
// Valores que não são texto ou estão ausentes.
titulosInvalidos.push(
  undefined,
  null,
  0,
  12345,
  -1,
  NaN,
  true,
  false,
  {},
  { titulo: 'Impressora parada' },
  [],
  ['Impressora parada'],
  () => 'Impressora parada',
  Symbol.for('titulo'),
);

describe('Property 3: validação do título', () => {
  it('usa ao menos 100 casos no total', () => {
    expect(
      titulosValidos.length + titulosInvalidos.length,
    ).toBeGreaterThanOrEqual(100);
  });

  // Feature: dominio-e-dados, Property 3: título válido nunca gera erro; título inválido sempre gera exatamente um erro de título
  // Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5
  it.each(titulosValidos.map((titulo) => [JSON.stringify(titulo), titulo]))(
    'título válido %s não gera erro',
    (_descricao, titulo) => {
      expect(validarTitulo(titulo)).toBeNull();
      expect(
        validarChamado({ ...dadosValidos, titulo } as DadosNovoChamado),
      ).toEqual([]);
    },
  );

  it.each(
    titulosInvalidos.map((titulo, i) => [
      `#${i} ${String(typeof titulo)}`,
      titulo,
    ]),
  )(
    'título inválido %s gera exatamente um erro de título',
    (_descricao, titulo) => {
      const erro = validarTitulo(titulo);
      expect(erro).not.toBeNull();
      expect(erro!.campo).toBe('titulo');
      expect(typeof erro!.mensagem).toBe('string');
      expect(erro!.mensagem.length).toBeGreaterThan(0);

      const erros = validarChamado({
        ...dadosValidos,
        titulo,
      } as DadosNovoChamado);
      expect(erros).toHaveLength(1);
      expect(erros[0].campo).toBe('titulo');
    },
  );
});

// Casos determinísticos para a Property 4 (descrição), reaproveitando PREENCHIMENTOS e textoComTamanho.
const descricoesValidas: string[] = [];
for (const tamanho of [1, 2, 5, 50, 500]) {
  for (const esquerda of PREENCHIMENTOS) {
    for (const direita of ['', '  ', '\n']) {
      descricoesValidas.push(esquerda + textoComTamanho(tamanho) + direita);
    }
  }
}
descricoesValidas.push(
  'Linha 1\nLinha 2\n\tLinha 3',
  'a b',
  '  texto com acentuação: ção, é, ü  ',
  '1',
  '.',
  '\u00a0x\u00a0',
);

const MENSAGEM_OBRIGATORIA = /obrigatória/;
const MENSAGEM_TIPO = /deve ser um texto/;

// Cada item: [rótulo, valor, mensagem esperada].
const descricoesInvalidas: Array<[string, unknown, string | RegExp]> = [];
// Ausentes e textos vazios ou só com espaços, tabs e quebras de linha.
descricoesInvalidas.push(['undefined', undefined, MENSAGEM_OBRIGATORIA]);
descricoesInvalidas.push(['null', null, MENSAGEM_OBRIGATORIA]);
for (const esquerda of PREENCHIMENTOS) {
  for (const direita of PREENCHIMENTOS) {
    descricoesInvalidas.push([
      `só espaços ${JSON.stringify(esquerda + direita)}`,
      esquerda + direita,
      MENSAGEM_OBRIGATORIA,
    ]);
  }
}
for (const texto of [
  '\t\t\t',
  '\n\n\n',
  '\r\n\r\n',
  ' \t \n \r ',
  '\u000b\u000c',
  '\u2003\u2003',
]) {
  descricoesInvalidas.push([
    `só espaços ${JSON.stringify(texto)}`,
    texto,
    MENSAGEM_OBRIGATORIA,
  ]);
}
// Tipos diferentes de texto.
const naoTexto = [
  ['número 0', 0],
  ['número 42', 42],
  ['número negativo', -1],
  ['NaN', NaN],
  ['Infinity', Infinity],
  ['true', true],
  ['false', false],
  ['objeto vazio', {}],
  ['objeto com texto', { descricao: 'texto' }],
  ['lista vazia', []],
  ['lista com texto', ['texto']],
  ['função', () => 'texto'],
  ['símbolo', Symbol.for('descricao')],
  ['bigint', 10n],
  ['data', new Date(0)],
  ['String objeto', Object('texto')],
];
for (const [rotulo, valor] of naoTexto) {
  descricoesInvalidas.push([rotulo, valor, MENSAGEM_TIPO]);
}

describe('Property 4: validação da descrição', () => {
  it('usa ao menos 100 casos no total', () => {
    expect(
      descricoesValidas.length + descricoesInvalidas.length,
    ).toBeGreaterThanOrEqual(100);
  });

  // Feature: dominio-e-dados, Property 4: descrição válida nunca gera erro; descrição inválida sempre gera exatamente um erro de descrição
  // Validates: Requirements 3.1, 3.2, 3.3
  it.each(
    descricoesValidas.map((descricao) => [
      JSON.stringify(descricao),
      descricao,
    ]),
  )('descrição válida %s não gera erro', (_rotulo, descricao) => {
    expect(validarDescricao(descricao)).toBeNull();
    expect(
      validarChamado({ ...dadosValidos, descricao } as DadosNovoChamado),
    ).toEqual([]);
  });

  it.each(
    descricoesInvalidas.map(([rotulo, valor, mensagem], i) => [
      `#${i} ${rotulo}`,
      valor,
      mensagem,
    ]),
  )(
    'descrição inválida %s gera exatamente um erro de descrição',
    (_rotulo, descricao, mensagem) => {
      const erro = validarDescricao(descricao);
      expect(erro).not.toBeNull();
      expect(erro!.campo).toBe('descricao');
      expect(erro!.mensagem).toMatch(mensagem);

      const erros = validarChamado({
        ...dadosValidos,
        descricao,
      } as DadosNovoChamado);
      expect(erros).toHaveLength(1);
      expect(erros[0].campo).toBe('descricao');
      expect(erros[0].mensagem).toMatch(mensagem);
    },
  );
});

// Casos determinísticos para a Property 5 (categoria, prioridade e solicitante).
const SEM_TEXTO = [
  undefined,
  null,
  0,
  1,
  NaN,
  true,
  false,
  {},
  [],
  () => 'Hardware',
  Symbol.for('valor'),
  10n,
  new Date(0),
];

/** Remove acentos do texto (ex.: "Média" vira "Media"). */
function semAcento(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/** Gera variações inválidas determinísticas de cada valor da lista fixa. */
function variacoesInvalidas(lista: readonly string[]): string[] {
  const variacoes: string[] = [];
  for (const valor of lista) {
    variacoes.push(
      valor.toLowerCase(),
      valor.toUpperCase(),
      semAcento(valor),
      semAcento(valor).toLowerCase(),
      ` ${valor}`,
      `${valor} `,
      `  ${valor}\t`,
      `\n${valor}\n`,
      `${valor}s`,
      valor.slice(0, -1),
      valor.slice(1),
      `${valor} ${valor}`,
    );
  }
  variacoes.push('', ' ', 'Urgente', 'Desconhecida', 'null', 'undefined');
  // Mantém só o que realmente difere de todos os valores válidos, sem repetição.
  return [...new Set(variacoes)].filter((v) => !lista.includes(v));
}

const categoriasInvalidas = [...variacoesInvalidas(CATEGORIAS), ...SEM_TEXTO];
const prioridadesInvalidas = [...variacoesInvalidas(PRIORIDADES), ...SEM_TEXTO];

const solicitantesValidos: string[] = [];
for (const nome of [
  'A',
  'Ana',
  'José da Silva',
  '1',
  '.',
  'ç',
  'Maria  Souza',
  'a'.repeat(300),
]) {
  for (const esquerda of PREENCHIMENTOS) {
    for (const direita of ['', '  ', '\n']) {
      solicitantesValidos.push(esquerda + nome + direita);
    }
  }
}

const solicitantesInvalidos: unknown[] = [];
for (const esquerda of PREENCHIMENTOS) {
  for (const direita of PREENCHIMENTOS) {
    solicitantesInvalidos.push(esquerda + direita);
  }
}
solicitantesInvalidos.push(
  '\u00a0',
  '\u2003\u2003',
  '\r\n\r\n',
  ...SEM_TEXTO,
  Object('Ana'),
);

const rotulo = (valor: unknown, i: number) =>
  `#${i} ${typeof valor} ${typeof valor === 'string' ? JSON.stringify(valor) : ''}`.trim();

describe('Property 5: categoria, prioridade e solicitante', () => {
  it('usa ao menos 100 casos no total', () => {
    const total =
      CATEGORIAS.length +
      PRIORIDADES.length +
      categoriasInvalidas.length +
      prioridadesInvalidas.length +
      solicitantesValidos.length +
      solicitantesInvalidos.length;
    expect(total).toBeGreaterThanOrEqual(100);
  });

  it('gera variações inválidas que cobrem caixa, acento e espaços', () => {
    expect(categoriasInvalidas).toEqual(
      expect.arrayContaining(['hardware', 'HARDWARE', ' Rede']),
    );
    expect(prioridadesInvalidas).toEqual(
      expect.arrayContaining(['Media', 'média', 'CRÍTICA', 'Critica']),
    );
  });

  // Feature: dominio-e-dados, Property 5: categoria, prioridade e solicitante só são aceitos quando pertencem exatamente ao conjunto válido
  // Validates: Requirements 4.3, 4.4, 4.5, 4.6, 4.7, 4.8
  it.each(CATEGORIAS.map((c) => [c]))(
    'categoria válida %s não gera erro',
    (categoria) => {
      expect(validarCategoria(categoria)).toBeNull();
      expect(
        validarChamado({ ...dadosValidos, categoria } as DadosNovoChamado),
      ).toEqual([]);
    },
  );

  it.each(categoriasInvalidas.map((v, i) => [rotulo(v, i), v]))(
    'categoria inválida %s gera exatamente um erro de categoria',
    (_rotulo, categoria) => {
      const erro = validarCategoria(categoria);
      expect(erro).not.toBeNull();
      expect(erro!.campo).toBe('categoria');
      expect(erro!.mensagem.length).toBeGreaterThan(0);

      const erros = validarChamado({
        ...dadosValidos,
        categoria,
      } as DadosNovoChamado);
      expect(erros).toHaveLength(1);
      expect(erros[0].campo).toBe('categoria');
    },
  );

  it.each(PRIORIDADES.map((p) => [p]))(
    'prioridade válida %s não gera erro',
    (prioridade) => {
      expect(validarPrioridade(prioridade)).toBeNull();
      expect(
        validarChamado({ ...dadosValidos, prioridade } as DadosNovoChamado),
      ).toEqual([]);
    },
  );

  it.each(prioridadesInvalidas.map((v, i) => [rotulo(v, i), v]))(
    'prioridade inválida %s gera exatamente um erro de prioridade',
    (_rotulo, prioridade) => {
      const erro = validarPrioridade(prioridade);
      expect(erro).not.toBeNull();
      expect(erro!.campo).toBe('prioridade');
      expect(erro!.mensagem.length).toBeGreaterThan(0);

      const erros = validarChamado({
        ...dadosValidos,
        prioridade,
      } as DadosNovoChamado);
      expect(erros).toHaveLength(1);
      expect(erros[0].campo).toBe('prioridade');
    },
  );

  it.each(solicitantesValidos.map((v, i) => [rotulo(v, i).slice(0, 60), v]))(
    'solicitante válido %s não gera erro',
    (_rotulo, solicitante) => {
      expect(validarSolicitante(solicitante)).toBeNull();
      expect(
        validarChamado({ ...dadosValidos, solicitante } as DadosNovoChamado),
      ).toEqual([]);
    },
  );

  it.each(solicitantesInvalidos.map((v, i) => [rotulo(v, i), v]))(
    'solicitante inválido %s gera exatamente um erro de solicitante',
    (_rotulo, solicitante) => {
      const erro = validarSolicitante(solicitante);
      expect(erro).not.toBeNull();
      expect(erro!.campo).toBe('solicitante');
      expect(erro!.mensagem.length).toBeGreaterThan(0);

      const erros = validarChamado({
        ...dadosValidos,
        solicitante,
      } as DadosNovoChamado);
      expect(erros).toHaveLength(1);
      expect(erros[0].campo).toBe('solicitante');
    },
  );
});
