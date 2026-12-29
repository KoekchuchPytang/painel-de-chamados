// Resumo dos chamados: total e contagem por status e por prioridade.
// Função pura: não usa DOM nem localStorage e não altera a lista recebida.

import { ORDEM_STATUS, PRIORIDADES } from './constantes';
import type { Chamado } from './modelo-chamado';

export type ResumoChamados = {
  total: number;
  porStatus: Record<string, number>;
  porPrioridade: Record<string, number>;
};

/**
 * Cria um objeto com todas as chaves informadas e contagem 0 em cada uma.
 */
function criarContagensZeradas(
  chaves: readonly string[],
): Record<string, number> {
  const contagens: Record<string, number> = {};
  for (const chave of chaves) {
    contagens[chave] = 0;
  }
  return contagens;
}

/**
 * Conta os chamados por status e por prioridade.
 * - `porStatus` tem uma chave para cada status de ORDEM_STATUS.
 * - `porPrioridade` tem uma chave para cada prioridade de PRIORIDADES.
 * - As chaves existem mesmo com contagem 0.
 * - Status ou prioridade desconhecidos não são contados (e não dão erro),
 *   mas o chamado continua somando no `total`.
 */
export function resumirChamados(chamados: Chamado[]): ResumoChamados {
  const porStatus = criarContagensZeradas(ORDEM_STATUS);
  const porPrioridade = criarContagensZeradas(PRIORIDADES);

  for (const chamado of chamados) {
    // Object.hasOwn evita contar valores como "constructor" (chaves herdadas).
    if (Object.hasOwn(porStatus, chamado?.status)) {
      porStatus[chamado.status] += 1;
    }
    if (Object.hasOwn(porPrioridade, chamado?.prioridade)) {
      porPrioridade[chamado.prioridade] += 1;
    }
  }

  return { total: chamados.length, porStatus, porPrioridade };
}
