// Regra 7: alerta de chamado parado.
// Função pura: não acessa DOM, localStorage nem o relógio do sistema.

import { Status } from './constantes.js';

/** @typedef {import('./modelo-chamado.js').Chamado} Chamado */

// Quantos dias sem atualização deixam um chamado ativo "parado".
export const DIAS_PARADO = 3;

// Quantos milissegundos tem um dia (24h x 60min x 60s x 1000ms).
const MILISSEGUNDOS_POR_DIA = 24 * 60 * 60 * 1000;

/**
 * Indica se o valor é um Date com data válida.
 * @param {unknown} valor
 * @returns {boolean}
 */
function ehDataValida(valor) {
  return valor instanceof Date && !Number.isNaN(valor.getTime());
}

/**
 * Diz se um Chamado está "parado": Aberto ou Em andamento e sem atualização
 * há mais de 3 dias. Exatamente 3 dias ainda não é parado.
 * Resolvido e Fechado nunca são parados. Data de atualização inválida devolve false.
 * Não muta `chamado`.
 * Lança `Error` quando `dataAtual` é ausente ou inválida (erro de uso da função).
 *
 * @param {Chamado} chamado
 * @param {Date} dataAtual data de referência (o domínio não lê o relógio)
 * @returns {boolean}
 */
export function estaParado(chamado, dataAtual) {
  if (!ehDataValida(dataAtual)) {
    throw new Error('A data atual é obrigatória e deve ser uma data válida.');
  }

  // Só chamados ativos podem ficar parados.
  const estaAtivo =
    chamado.status === Status.ABERTO || chamado.status === Status.EM_ANDAMENTO;
  if (!estaAtivo) {
    return false;
  }

  if (!ehDataValida(chamado.dataAtualizacao)) {
    return false;
  }

  // Tempo desde a última atualização, em milissegundos.
  const tempoSemAtualizar =
    dataAtual.getTime() - chamado.dataAtualizacao.getTime();

  // "Mais de 3 dias": o limite exato (3 dias) não conta.
  return tempoSemAtualizar > DIAS_PARADO * MILISSEGUNDOS_POR_DIA;
}
