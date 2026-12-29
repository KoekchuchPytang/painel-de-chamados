import { describe, expect, it } from 'vitest';
import { ORDEM_STATUS, PRIORIDADES, Status } from './constantes';
import type { Chamado } from './modelo-chamado';
import { resumirChamados } from './resumo-chamados';

// Chamado mínimo: o resumo só olha status e prioridade.
function chamado(status: string, prioridade: string): Chamado {
  // Texto no lugar de Status/Prioridade: o resumo também recebe valores desconhecidos.
  return { status, prioridade } as unknown as Chamado;
}

describe('resumirChamados', () => {
  it('lista vazia: total 0 e todas as chaves com 0', () => {
    const resumo = resumirChamados([]);

    expect(resumo.total).toBe(0);
    expect(Object.keys(resumo.porStatus)).toEqual(ORDEM_STATUS);
    expect(Object.keys(resumo.porPrioridade)).toEqual(PRIORIDADES);
    expect(Object.values(resumo.porStatus)).toEqual([0, 0, 0, 0]);
    expect(Object.values(resumo.porPrioridade)).toEqual([0, 0, 0, 0]);
  });

  it.each(ORDEM_STATUS)('conta um chamado com status %s', (status) => {
    const resumo = resumirChamados([chamado(status, 'Baixa')]);

    expect(resumo.porStatus[status]).toBe(1);
    expect(resumo.total).toBe(1);
    // Os outros status continuam em 0.
    const somaStatus = Object.values(resumo.porStatus).reduce((a, b) => a + b);
    expect(somaStatus).toBe(1);
  });

  it.each(PRIORIDADES)('conta um chamado com prioridade %s', (prioridade) => {
    const resumo = resumirChamados([chamado(Status.ABERTO, prioridade)]);

    expect(resumo.porPrioridade[prioridade]).toBe(1);
    const somaPrioridades = Object.values(resumo.porPrioridade).reduce(
      (a, b) => a + b,
    );
    expect(somaPrioridades).toBe(1);
  });

  it('combina vários chamados nas duas contagens', () => {
    const resumo = resumirChamados([
      chamado(Status.ABERTO, 'Alta'),
      chamado(Status.ABERTO, 'Baixa'),
      chamado(Status.FECHADO, 'Alta'),
    ]);

    expect(resumo).toEqual({
      total: 3,
      porStatus: {
        [Status.ABERTO]: 2,
        [Status.EM_ANDAMENTO]: 0,
        [Status.RESOLVIDO]: 0,
        [Status.FECHADO]: 1,
      },
      porPrioridade: { Baixa: 1, Média: 0, Alta: 2, Crítica: 0 },
    });
  });

  it('ignora status e prioridade desconhecidos sem lançar erro', () => {
    const resumo = resumirChamados([
      chamado('Inventado', 'Urgentíssima'),
      chamado('constructor', 'toString'),
      chamado(Status.RESOLVIDO, 'Crítica'),
    ]);

    expect(resumo.total).toBe(3);
    expect(resumo.porStatus[Status.RESOLVIDO]).toBe(1);
    expect(resumo.porPrioridade['Crítica']).toBe(1);
    expect(Object.keys(resumo.porStatus)).toEqual(ORDEM_STATUS);
    expect(Object.keys(resumo.porPrioridade)).toEqual(PRIORIDADES);
  });

  it('não muta a lista recebida', () => {
    const lista = [chamado(Status.ABERTO, 'Alta')];
    const copia = structuredClone(lista);

    resumirChamados(lista);

    expect(lista).toEqual(copia);
  });
});
