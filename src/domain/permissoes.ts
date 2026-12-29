// Regras de permissão do Painel de Chamados.
// Função pura: não acessa DOM, localStorage nem o relógio do sistema.

import { Acao, Perfil } from './constantes.js';

/**
 * Indica se o perfil informado pode executar a ação informada.
 * Somente o Atendente pode assumir, mudar o status ou fechar um Chamado.
 * A comparação diferencia maiúsculas de minúsculas. Perfil ou ação ausentes,
 * inválidos ou desconhecidos resultam em `false`, sem lançar erro.
 *
 * @param {Perfil} perfil
 * @param {import('./constantes.js').Acao} acao
 * @returns {boolean} verdadeiro somente quando perfil === Perfil.ATENDENTE e acao é uma Acao válida
 */
export function permiteAcao(perfil, acao) {
  if (perfil !== Perfil.ATENDENTE) {
    return false;
  }
  return Object.values(Acao).includes(acao);
}
