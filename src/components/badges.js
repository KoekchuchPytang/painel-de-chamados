import { PRIORIDADES, Status } from '../domain/constantes.js';
import { criarElemento } from './elemento.js';

// Mapa de status -> classe de cor. As chaves vêm das constantes do domínio,
// então os textos dos status não são repetidos aqui.
const CLASSES_STATUS = {
  [Status.ABERTO]: 'badge-status-aberto',
  [Status.EM_ANDAMENTO]: 'badge-status-em-andamento',
  [Status.RESOLVIDO]: 'badge-status-resolvido',
  [Status.FECHADO]: 'badge-status-fechado',
};

// Mapa de prioridade -> classe de cor. PRIORIDADES é uma lista na ordem
// Baixa, Média, Alta, Crítica; por isso usamos a posição de cada uma.
const CLASSES_PRIORIDADE = {
  [PRIORIDADES[0]]: 'badge-prioridade-baixa',
  [PRIORIDADES[1]]: 'badge-prioridade-media',
  [PRIORIDADES[2]]: 'badge-prioridade-alta',
  [PRIORIDADES[3]]: 'badge-prioridade-critica',
};

/**
 * Monta o <span> do badge. Valor fora do domínio recebe só a classe "badge",
 * com o texto recebido (vazio para undefined, null e ''). Nunca lança erro.
 * @param {Record<string, string>} mapaClasses
 * @param {unknown} valor
 * @returns {HTMLElement}
 */
function criarBadge(mapaClasses, valor) {
  const classes = ['badge'];

  // Object.hasOwn evita confundir o valor com chaves herdadas (ex.: "constructor").
  if (typeof valor === 'string' && Object.hasOwn(mapaClasses, valor)) {
    classes.push(mapaClasses[valor]);
  }

  const texto = valor === undefined || valor === null ? '' : String(valor);
  return criarElemento('span', { classe: classes.join(' '), texto });
}

/**
 * Badge de status: <span class="badge badge-status-<x>">texto</span>.
 * O texto é o próprio valor de Status. Valor fora do domínio: só a classe "badge",
 * com o texto recebido (ou vazio para undefined, null e ''). Nunca lança.
 * @param {import('../domain/constantes.js').Status} status
 * @returns {HTMLElement}
 */
export function criarBadgeStatus(status) {
  return criarBadge(CLASSES_STATUS, status);
}

/**
 * Badge de prioridade: <span class="badge badge-prioridade-<x>">texto</span>.
 * Mesmas regras do badge de status.
 * @param {import('../domain/constantes.js').Prioridade} prioridade
 * @returns {HTMLElement}
 */
export function criarBadgePrioridade(prioridade) {
  return criarBadge(CLASSES_PRIORIDADE, prioridade);
}
