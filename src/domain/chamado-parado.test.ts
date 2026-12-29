import { describe, expect, it } from 'vitest';
import { estaParado } from './chamado-parado';
import { Status } from './constantes';
import type { Chamado } from './modelo-chamado';

// Data atual fixa: os testes nunca dependem do relógio.
const DATA_ATUAL = new Date('2026-03-10T12:00:00.000Z');

/** Monta um chamado mínimo com status e data de atualização. */
function montarChamado(status: Status, dataAtualizacao: Date): Chamado {
  // O chamado é mínimo de propósito; o cast diz ao TypeScript que o resto não importa aqui.
  return {
    id: '1',
    titulo: 'Teste',
    status,
    dataAtualizacao,
  } as unknown as Chamado;
}

describe('estaParado', () => {
  it.each([
    ['Aberto', Status.ABERTO],
    ['Em andamento', Status.EM_ANDAMENTO],
  ])('%s sem atualização há mais de 3 dias é parado', (_nome, status) => {
    // 3 dias e 1 segundo antes da data atual.
    const chamado = montarChamado(status, new Date('2026-03-07T11:59:59.000Z'));
    expect(estaParado(chamado, DATA_ATUAL)).toBe(true);
  });

  it('exatamente 3 dias não é parado', () => {
    const chamado = montarChamado(
      Status.ABERTO,
      new Date('2026-03-07T12:00:00.000Z'),
    );
    expect(estaParado(chamado, DATA_ATUAL)).toBe(false);
  });

  it('atualizado há menos de 3 dias não é parado', () => {
    const chamado = montarChamado(
      Status.EM_ANDAMENTO,
      new Date('2026-03-08T12:00:00.000Z'),
    );
    expect(estaParado(chamado, DATA_ATUAL)).toBe(false);
  });

  it.each([
    ['Resolvido', Status.RESOLVIDO],
    ['Fechado', Status.FECHADO],
  ])('%s antigo nunca é parado', (_nome, status) => {
    const chamado = montarChamado(status, new Date('2026-01-01T12:00:00.000Z'));
    expect(estaParado(chamado, DATA_ATUAL)).toBe(false);
  });

  it.each([
    ['ausente', undefined],
    ['Invalid Date', new Date('texto inválido')],
  ])('data atual %s lança erro', (_nome, dataInvalida) => {
    const chamado = montarChamado(
      Status.ABERTO,
      new Date('2026-01-01T12:00:00.000Z'),
    );
    expect(() => estaParado(chamado, dataInvalida as unknown as Date)).toThrow(
      Error,
    );
  });

  it('data de atualização inválida devolve false', () => {
    const chamado = montarChamado(Status.ABERTO, new Date('texto inválido'));
    expect(estaParado(chamado, DATA_ATUAL)).toBe(false);
  });

  it('não muta o chamado recebido', () => {
    const chamado = montarChamado(
      Status.ABERTO,
      new Date('2026-01-01T12:00:00.000Z'),
    );
    const copiaAntes = structuredClone(chamado);
    estaParado(chamado, DATA_ATUAL);
    expect(chamado).toEqual(copiaAntes);
  });
});
