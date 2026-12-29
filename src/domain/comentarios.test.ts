import { describe, it, expect } from 'vitest';
import { adicionarComentario } from './comentarios';
import { Status } from './constantes';
import type { Chamado } from './modelo-chamado';

const DATA_CRIACAO = new Date('2024-05-10T14:30:00.000Z');
const DATA_ATUAL = new Date('2024-05-11T09:00:00.000Z');

const COMENTARIO_ANTIGO = {
  autor: 'Bruno',
  texto: 'Reiniciei o serviço.',
  data: new Date('2024-05-10T15:00:00.000Z'),
};

// Monta um Chamado completo; `sobrescritas` altera apenas os campos do teste.
function chamadoCom(sobrescritas: Record<string, unknown> = {}): Chamado {
  // O cast permite campos de teste fora do tipo (por exemplo, id numérico ou dados inválidos).
  return {
    id: 1,
    titulo: 'Impressora sem toner',
    descricao: 'A impressora do 2º andar parou de imprimir.',
    categoria: 'Hardware',
    prioridade: 'Alta',
    status: Status.ABERTO,
    solicitante: 'Ana',
    responsavel: null,
    dataCriacao: DATA_CRIACAO,
    dataAtualizacao: DATA_CRIACAO,
    comentarios: [],
    ...sobrescritas,
  } as unknown as Chamado;
}

describe('adicionarComentario', () => {
  it('adiciona o comentário com autor, texto e data', () => {
    const resultado = adicionarComentario(
      chamadoCom(),
      'Ana',
      'Ainda sem toner.',
      DATA_ATUAL,
    );

    expect(resultado.sucesso).toBe(true);
    expect(resultado.chamado!.comentarios).toEqual([
      { autor: 'Ana', texto: 'Ainda sem toner.', data: DATA_ATUAL },
    ]);
    expect(resultado.chamado!.dataAtualizacao).toEqual(DATA_ATUAL);
  });

  it('grava o texto sem espaços nas pontas', () => {
    const resultado = adicionarComentario(
      chamadoCom(),
      'Ana',
      '  Ainda sem toner.  ',
      DATA_ATUAL,
    );

    expect(resultado.chamado!.comentarios[0].texto).toBe('Ainda sem toner.');
  });

  it('recusa texto vazio', () => {
    const resultado = adicionarComentario(chamadoCom(), 'Ana', '', DATA_ATUAL);

    expect(resultado.sucesso).toBe(false);
    expect(resultado.motivo).toMatch(/vazio/);
  });

  it('recusa texto só com espaços', () => {
    const resultado = adicionarComentario(
      chamadoCom(),
      'Ana',
      '   ',
      DATA_ATUAL,
    );

    expect(resultado.sucesso).toBe(false);
  });

  it('recusa autor vazio', () => {
    const resultado = adicionarComentario(chamadoCom(), '  ', 'Oi', DATA_ATUAL);

    expect(resultado.sucesso).toBe(false);
    expect(resultado.motivo).toMatch(/autor/);
  });

  it('recusa comentário em chamado Fechado', () => {
    const resultado = adicionarComentario(
      chamadoCom({ status: Status.FECHADO }),
      'Ana',
      'Oi',
      DATA_ATUAL,
    );

    expect(resultado.sucesso).toBe(false);
    expect(resultado.motivo).toMatch(/Fechado/);
  });

  it('aceita comentário em chamado Resolvido', () => {
    const resultado = adicionarComentario(
      chamadoCom({ status: Status.RESOLVIDO }),
      'Ana',
      'Obrigada!',
      DATA_ATUAL,
    );

    expect(resultado.sucesso).toBe(true);
  });

  it.each([
    ['ausente', undefined],
    ['texto', '2024-05-11'],
    ['Date inválido', new Date('data inválida')],
  ])('lança Error quando a data é %s', (_nome, data) => {
    expect(() =>
      adicionarComentario(chamadoCom(), 'Ana', 'Oi', data as unknown as Date),
    ).toThrow(Error);
  });

  it('não muta o chamado recebido', () => {
    const chamado = chamadoCom({ comentarios: [COMENTARIO_ANTIGO] });

    adicionarComentario(chamado, 'Ana', 'Oi', DATA_ATUAL);

    expect(chamado.comentarios).toEqual([COMENTARIO_ANTIGO]);
    expect(chamado.dataAtualizacao).toEqual(DATA_CRIACAO);
  });

  it('acrescenta o novo comentário ao fim da lista', () => {
    const resultado = adicionarComentario(
      chamadoCom({ comentarios: [COMENTARIO_ANTIGO] }),
      'Ana',
      'Segundo',
      DATA_ATUAL,
    );

    expect(resultado.chamado!.comentarios.map((c) => c.texto)).toEqual([
      'Reiniciei o serviço.',
      'Segundo',
    ]);
  });
});
