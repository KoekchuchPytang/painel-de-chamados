import { describe, it, expect } from 'vitest';
import { criarChamado } from './modelo-chamado';
import { Status } from './constantes';
import type { Categoria, Prioridade } from './constantes';
import type { DadosNovoChamado } from './modelo-chamado';

// Dados válidos usados em todos os testes (a validação dos campos é testada em outra tarefa).
function dadosValidos(
  sobrescritas: Record<string, unknown> = {},
): DadosNovoChamado {
  // O cast permite sobrescrever campos com valores de teste fora do tipo.
  return {
    titulo: 'Impressora sem toner',
    descricao: 'A impressora do 2º andar parou de imprimir.',
    categoria: 'Hardware',
    prioridade: 'Alta',
    solicitante: 'Ana',
    ...sobrescritas,
  } as DadosNovoChamado;
}

describe('criarChamado', () => {
  it('cria um Chamado Aberto, sem id nem responsável, com datas iguais a dataAtual', () => {
    const dataAtual = new Date('2024-05-10T14:30:00.000Z');

    const resultado = criarChamado(dadosValidos(), dataAtual);

    expect(resultado.sucesso).toBe(true);
    expect(resultado.chamado).toEqual({
      id: null,
      titulo: 'Impressora sem toner',
      descricao: 'A impressora do 2º andar parou de imprimir.',
      categoria: 'Hardware',
      prioridade: 'Alta',
      status: Status.ABERTO,
      solicitante: 'Ana',
      responsavel: null,
      dataCriacao: new Date('2024-05-10T14:30:00.000Z'),
      dataAtualizacao: new Date('2024-05-10T14:30:00.000Z'),
      comentarios: [],
    });
  });

  it.each([
    ['ausente', undefined],
    ['nula', null],
    ['Date inválida', new Date('texto qualquer')],
    ['texto em vez de Date', '2024-05-10'],
  ])('recusa a criação quando dataAtual é %s', (_descricao, dataAtual) => {
    const resultado = criarChamado(dadosValidos(), dataAtual as Date);

    expect(resultado.sucesso).toBe(false);
    expect(resultado.chamado).toBeUndefined();
    expect(resultado.erros).toHaveLength(1);
    expect(resultado.erros![0].campo).toBe('dataAtual');
    expect(resultado.erros![0].mensagem).toBe(
      'A data atual é obrigatória e deve ser uma data válida.',
    );
  });

  it('grava o título sem espaços nas pontas', () => {
    const resultado = criarChamado(
      dadosValidos({ titulo: '   Impressora sem toner  ' }),
      new Date('2024-05-10T14:30:00.000Z'),
    );

    expect(resultado.sucesso).toBe(true);
    expect(resultado.chamado!.titulo).toBe('Impressora sem toner');
  });

  it('grava o solicitante sem espaços nas pontas', () => {
    const resultado = criarChamado(
      dadosValidos({ solicitante: '  Ana  ' }),
      new Date('2024-05-10T14:30:00.000Z'),
    );

    expect(resultado.sucesso).toBe(true);
    expect(resultado.chamado!.solicitante).toBe('Ana');
  });
});

// Casos fixos e determinísticos: produto de listas fixas (sem aleatoriedade).
const titulosValidos = [
  'Impressora sem toner',
  '   Rede lenta no 3º andar  ',
  'Abcde',
];
const descricoesValidas = [
  'A impressora do 2º andar parou de imprimir.',
  '  Acesso negado ao sistema.  ',
];
const categoriasValidas: Categoria[] = [
  'Hardware',
  'Software',
  'Rede',
  'Acesso',
  'Outros',
];
const prioridadesValidas: Prioridade[] = ['Baixa', 'Média', 'Alta', 'Crítica'];
const solicitantesValidos = ['Ana', 'Beatriz', 'José da Silva'];
const datasValidas = [
  new Date('1970-01-01T00:00:00.000Z'),
  new Date('2024-05-10T14:30:00.000Z'),
  new Date('2099-12-31T23:59:59.999Z'),
];

function montarCombinacoes() {
  const combinacoes: Array<{ dados: DadosNovoChamado; dataAtual: Date }> = [];
  for (const titulo of titulosValidos) {
    for (const descricao of descricoesValidas) {
      for (const categoria of categoriasValidas) {
        for (const prioridade of prioridadesValidas) {
          for (const solicitante of solicitantesValidos) {
            for (const dataAtual of datasValidas) {
              combinacoes.push({
                dados: {
                  titulo,
                  descricao,
                  categoria,
                  prioridade,
                  solicitante,
                },
                dataAtual,
              });
            }
          }
        }
      }
    }
  }
  return combinacoes;
}

describe('criarChamado: criação válida (parametrizado)', () => {
  // Feature: dominio-e-dados, Property 1: Criação de chamado válido produz um Chamado completo e consistente
  // **Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.9**
  it('produz um Chamado completo e consistente para todas as combinações válidas', () => {
    const combinacoes = montarCombinacoes();
    expect(combinacoes.length).toBeGreaterThanOrEqual(100);

    for (const { dados, dataAtual } of combinacoes) {
      const copiaDados = { ...dados };
      const copiaData = new Date(dataAtual.getTime());

      const resultado = criarChamado(dados, dataAtual);
      expect(resultado.sucesso).toBe(true);
      const chamado = resultado.chamado!;
      expect(chamado.titulo).toBe(dados.titulo.trim());
      expect(chamado.descricao).toBe(dados.descricao);
      expect(chamado.categoria).toBe(dados.categoria);
      expect(chamado.prioridade).toBe(dados.prioridade);
      expect(chamado.solicitante).toBe(dados.solicitante.trim());
      expect(chamado.status).toBe(Status.ABERTO);
      expect(chamado.responsavel).toBeNull();
      expect(chamado.id).toBeNull();
      expect(chamado.comentarios).toEqual([]);
      expect(chamado.dataCriacao.getTime()).toBe(dataAtual.getTime());
      expect(chamado.dataAtualizacao.getTime()).toBe(dataAtual.getTime());

      // Parâmetros recebidos não são alterados.
      expect(dados).toEqual(copiaDados);
      expect(dataAtual.getTime()).toBe(copiaData.getTime());
    }
  });
});

// Variantes fixas de valor inválido por campo (sem aleatoriedade).
const variantesInvalidas: Record<string, unknown[]> = {
  titulo: ['', '    ', 'abcd', undefined, null, 12345],
  descricao: ['', ' \t\n ', undefined, null, 42],
  categoria: ['', 'hardware', 'Impressora', undefined, null],
  prioridade: ['', 'média', 'Urgente', undefined, null],
  solicitante: ['', '   ', undefined, null, 7],
};
const camposDoChamado = [
  'titulo',
  'descricao',
  'categoria',
  'prioridade',
  'solicitante',
];
const VARIANTES_POR_SUBCONJUNTO = 4;

function montarCasosInvalidos() {
  const casos: Array<{ campos: string[]; dados: DadosNovoChamado }> = [];
  // Os 31 subconjuntos não vazios dos 5 campos, via máscara de bits.
  for (let mascara = 1; mascara < 1 << camposDoChamado.length; mascara++) {
    const campos = camposDoChamado.filter(
      (_, indice) => mascara & (1 << indice),
    );
    for (let variante = 0; variante < VARIANTES_POR_SUBCONJUNTO; variante++) {
      const dados: Record<string, unknown> = dadosValidos();
      campos.forEach((campo, posicao) => {
        const lista = variantesInvalidas[campo];
        dados[campo] = lista[(variante + posicao) % lista.length];
      });
      casos.push({ campos, dados: dados as DadosNovoChamado });
    }
  }
  return casos;
}

describe('criarChamado: dados inválidos (parametrizado)', () => {
  // Feature: dominio-e-dados, Property 2: Dados inválidos nunca geram um Chamado e geram exatamente um erro por campo inválido
  // **Validates: Requirements 1.7, 4.9**
  it('não cria Chamado e devolve exatamente um erro por campo inválido', () => {
    const casos = montarCasosInvalidos();
    expect(casos.length).toBeGreaterThanOrEqual(100);

    const dataAtual = new Date('2024-05-10T14:30:00.000Z');
    for (const { campos, dados } of casos) {
      const resultado = criarChamado(dados, dataAtual);

      expect(resultado.sucesso).toBe(false);
      expect(resultado.chamado).toBeUndefined();
      expect(resultado.erros).toHaveLength(campos.length);
      expect(resultado.erros!.map((erro) => erro.campo).sort()).toEqual(
        [...campos].sort(),
      );
      for (const erro of resultado.erros!) {
        expect(typeof erro.mensagem).toBe('string');
        expect(erro.mensagem.length).toBeGreaterThan(0);
      }
    }
  });
});

// Valores fixos de dataAtual inválida (sem aleatoriedade).
const datasInvalidas: unknown[] = [
  undefined,
  null,
  new Date('texto qualquer'),
  '2024-05-10',
  1715351400000,
];

function montarCasosDeImutabilidade() {
  const casos: Array<{
    tipo: string;
    dados: DadosNovoChamado;
    dataAtual: unknown;
  }> = [];
  // Sucesso: todas as combinações válidas.
  for (const { dados, dataAtual } of montarCombinacoes()) {
    casos.push({ tipo: 'sucesso', dados, dataAtual });
  }
  // Recusa por dados inválidos, com dataAtual válida.
  for (const { dados } of montarCasosInvalidos()) {
    casos.push({
      tipo: 'dados inválidos',
      dados,
      dataAtual: new Date('2024-05-10T14:30:00.000Z'),
    });
  }
  // Recusa por dataAtual inválida, com dados válidos.
  for (const dataAtual of datasInvalidas) {
    casos.push({
      tipo: 'dataAtual inválida',
      dados: dadosValidos(),
      dataAtual,
    });
  }
  return casos;
}

describe('criarChamado: imutabilidade dos parâmetros (parametrizado)', () => {
  // Feature: dominio-e-dados, Property 10: Toda ação do domínio devolve um novo objeto e nunca modifica os parâmetros recebidos
  // **Validates: Requirements 1.10**
  it('não modifica dados nem dataAtual e devolve objetos novos, em sucesso e em recusa', () => {
    const casos = montarCasosDeImutabilidade();
    expect(casos.length).toBeGreaterThanOrEqual(100);

    for (const { tipo, dados, dataAtual } of casos) {
      const copiaDados = structuredClone(dados);
      const copiaDataAtual = structuredClone(dataAtual);

      const resultado = criarChamado(dados, dataAtual as Date);

      expect(resultado.sucesso).toBe(tipo === 'sucesso');
      expect(dados).toStrictEqual(copiaDados);
      if (dataAtual instanceof Date) {
        expect(
          Object.is(dataAtual.getTime(), (copiaDataAtual as Date).getTime()),
        ).toBe(true);
      } else {
        expect(dataAtual).toStrictEqual(copiaDataAtual);
      }

      if (resultado.sucesso) {
        expect(resultado.chamado).not.toBe(dados);
        expect(resultado.chamado!.dataCriacao).not.toBe(dataAtual);
        expect(resultado.chamado!.dataAtualizacao).not.toBe(dataAtual);
        expect(resultado.chamado!.dataCriacao).not.toBe(
          resultado.chamado!.dataAtualizacao,
        );
      }
    }
  });
});
