// Ordenação de chamados por prioridade e data de criação.
// Função pura: sem DOM, sem localStorage e sem ler o relógio.

import { PRIORIDADES } from './constantes';
import type { Chamado } from './modelo-chamado';

/** Opções de ordenação por data. */
export const Ordenacao = {
  MAIS_ANTIGO_PRIMEIRO: 'maisAntigoPrimeiro',
  MAIS_RECENTE_PRIMEIRO: 'maisRecentePrimeiro',
} as const;
// União dos valores de Ordenacao: 'maisAntigoPrimeiro' | 'maisRecentePrimeiro'
export type OrdenacaoPorData = (typeof Ordenacao)[keyof typeof Ordenacao];

/**
 * Ranking da prioridade: é a posição em PRIORIDADES (Baixa=0 ... Crítica=3).
 * Quanto maior o número, mais urgente. Prioridade desconhecida vale -1,
 * ou seja, fica depois de todas as válidas.
 */
function rankingDaPrioridade(chamado: Chamado): number {
  // Lista tipada como texto simples, para aceitar prioridades desconhecidas (-1).
  const prioridades: readonly string[] = PRIORIDADES;
  return prioridades.indexOf(chamado.prioridade);
}

/**
 * Converte a data de criação em milissegundos.
 * No modelo, dataCriacao é um Date (getTime preserva os milissegundos).
 * Texto é aceito para dados serializados (Date.parse).
 * Devolve null se a data for inválida ou de qualquer outro tipo.
 */
function milissegundosDaCriacao(chamado: Chamado): number | null {
  // `unknown`: dados serializados podem trazer texto (ou outro tipo) no lugar de Date.
  const data: unknown = chamado.dataCriacao;
  let milissegundos: number;

  if (data instanceof Date) {
    milissegundos = data.getTime(); // NaN se for um Date inválido
  } else if (typeof data === 'string') {
    milissegundos = Date.parse(data); // NaN se não for uma data
  } else {
    return null; // ausente ou de outro tipo
  }

  return Number.isNaN(milissegundos) ? null : milissegundos;
}

/**
 * Ordena Chamados. Função pura: devolve uma lista nova e não altera a recebida.
 *
 * Critérios, nesta ordem:
 *  1. Prioridade: Crítica, Alta, Média, Baixa, valendo para qualquer Ordenacao.
 *     Prioridade fora de PRIORIDADES fica depois de todas as válidas.
 *  2. Dentro da mesma prioridade, dataCriacao (não dataAtualizacao): mais antiga
 *     primeiro (padrão) ou mais recente primeiro. Data inválida fica depois das válidas.
 *  3. Empates mantêm a ordem recebida (Array.prototype.sort é estável).
 *
 * Ordenacao ausente ou desconhecida usa MAIS_ANTIGO_PRIMEIRO, sem lançar erro.
 */
export function ordenarChamados(
  chamados: Chamado[],
  ordenacao: OrdenacaoPorData = Ordenacao.MAIS_ANTIGO_PRIMEIRO,
): Chamado[] {
  // Só o valor "mais recente primeiro" inverte a data; qualquer outro usa o padrão.
  const maisRecentePrimeiro = ordenacao === Ordenacao.MAIS_RECENTE_PRIMEIRO;

  // Cópia rasa: o sort muda o array em que é chamado, então nunca o da entrada.
  return [...chamados].sort((a, b) => {
    // Passo 1: prioridade. Maior ranking vem antes (b - a).
    const diferencaDePrioridade =
      rankingDaPrioridade(b) - rankingDaPrioridade(a);
    if (diferencaDePrioridade !== 0) {
      return diferencaDePrioridade;
    }

    // Passo 2: mesma prioridade, compara a data de criação.
    const dataA = milissegundosDaCriacao(a);
    const dataB = milissegundosDaCriacao(b);

    // Passo 2a: data inválida vai para depois das válidas (sem subtrair null).
    if (dataA === null && dataB === null) {
      return 0; // Passo 3: empate, o sort estável mantém a ordem recebida.
    }
    if (dataA === null) {
      return 1; // a é inválida: a vai depois
    }
    if (dataB === null) {
      return -1; // b é inválida: a vem antes
    }

    // Passo 2b: duas datas válidas. Antigo primeiro: a - b. Recente primeiro: b - a.
    return maisRecentePrimeiro ? dataB - dataA : dataA - dataB;
  });
}
