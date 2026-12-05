import { describe, it, expect } from 'vitest';
import { criarChamado } from './modelo-chamado.js';
import { Status } from './constantes.js';

// Dados válidos usados em todos os testes (a validação dos campos é testada em outra tarefa).
function dadosValidos(sobrescritas = {}) {
  return {
    titulo: 'Impressora sem toner',
    descricao: 'A impressora do 2º andar parou de imprimir.',
    categoria: 'Hardware',
    prioridade: 'Alta',
    solicitante: 'Ana',
    ...sobrescritas,
  };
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
    const resultado = criarChamado(dadosValidos(), dataAtual);

    expect(resultado.sucesso).toBe(false);
    expect(resultado.chamado).toBeUndefined();
    expect(resultado.erros).toHaveLength(1);
    expect(resultado.erros[0].campo).toBe('dataAtual');
    expect(resultado.erros[0].mensagem).toBe('A data atual é obrigatória e deve ser uma data válida.');
  });

  it('grava o título sem espaços nas pontas', () => {
    const resultado = criarChamado(
      dadosValidos({ titulo: '   Impressora sem toner  ' }),
      new Date('2024-05-10T14:30:00.000Z'),
    );

    expect(resultado.sucesso).toBe(true);
    expect(resultado.chamado.titulo).toBe('Impressora sem toner');
  });
});
