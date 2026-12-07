import { estaParado } from '../domain/chamado-parado.js';
import { criarElemento } from './elemento.js';

// Texto do aviso. Fica em texto (e não só em cor) para ser acessível.
export const TEXTO_AVISO_PARADO = 'Parado há mais de 3 dias';

/**
 * Cria o aviso "Parado há mais de 3 dias" quando o chamado está parado.
 * Devolve null quando não há o que avisar: chamado recente, Resolvido, Fechado
 * ou quando `obterDataAtual` não foi informada (sem data, não dá para avaliar).
 * A regra de "parado" vive no domínio; aqui só se decide mostrar ou não.
 * @param {import('../domain/modelo-chamado.js').Chamado} chamado
 * @param {(() => Date)|undefined} obterDataAtual devolve a data atual
 * @returns {HTMLElement|null}
 */
export function criarAvisoParado(chamado, obterDataAtual) {
  if (typeof obterDataAtual !== 'function') {
    return null;
  }

  if (!estaParado(chamado, obterDataAtual())) {
    return null;
  }

  // role="status" faz leitores de tela anunciarem o aviso com educação.
  return criarElemento('p', {
    classe: 'aviso-parado',
    'data-campo': 'aviso-parado',
    role: 'status',
    texto: TEXTO_AVISO_PARADO,
  });
}
