// Filtragem de chamados por status, categoria e prioridade.
// Funções puras: sem DOM, sem localStorage e sem ler o relógio.

import { CATEGORIAS, PRIORIDADES, Status } from './constantes.js';
import { normalizarTexto } from './normalizar-texto.js';

/** @typedef {import('./modelo-chamado.js').Chamado} Chamado */

/**
 * @typedef {Object} Filtros
 * @property {string} status       um valor de Status, ou '' para "Todos"
 * @property {string} categoria    um valor de CATEGORIAS, ou '' para "Todas"
 * @property {string} prioridade   um valor de PRIORIDADES, ou '' para "Todas"
 */

/**
 * Filtros sem nenhuma seleção. Congelado para ninguém alterar por engano.
 * @type {Readonly<Filtros>}
 */
export const FILTROS_VAZIOS = Object.freeze({
  status: '',
  categoria: '',
  prioridade: '',
});

/**
 * Diz se um filtro está ativo, ou seja, se o valor pertence ao conjunto válido.
 * Valores fora do conjunto ('' , undefined, null, textos desconhecidos) contam como inativos.
 * @param {unknown} valor valor escolhido no filtro
 * @param {unknown[]} valoresValidos valores permitidos
 * @returns {boolean}
 */
function filtroAtivo(valor, valoresValidos) {
  return valoresValidos.includes(valor);
}

/**
 * Filtra chamados por status, categoria e prioridade.
 *  - Sempre devolve uma lista nova (mesmo sem filtros), mantendo a ordem recebida.
 *  - Filtro com valor inválido (inclusive '', undefined e null) é ignorado.
 *  - Todos os filtros ativos valem ao mesmo tempo (interseção).
 *  - Busca: termo normalizado (sem caixa/acento, sem espaços nas pontas) procurado
 *    no título e na descrição; termo vazio ou só espaços não filtra.
 *  - Não altera a lista nem os chamados recebidos.
 *  - Se `chamados` não for uma lista, devolve [].
 *
 * @param {Chamado[]} chamados lista de chamados
 * @param {Partial<Filtros>} [filtros] filtros escolhidos
 * @param {string} [termoBusca] texto procurado no título e na descrição
 * @returns {Chamado[]}
 */
export function filtrarChamados(
  chamados,
  filtros = FILTROS_VAZIOS,
  termoBusca = '',
) {
  if (!Array.isArray(chamados)) {
    return [];
  }

  // Se filtros for null ou outro valor sem propriedades, usa um objeto vazio.
  const escolhas = filtros ?? {};

  const filtrarStatus = filtroAtivo(escolhas.status, Object.values(Status));
  const filtrarCategoria = filtroAtivo(escolhas.categoria, CATEGORIAS);
  const filtrarPrioridade = filtroAtivo(escolhas.prioridade, PRIORIDADES);

  // Termo sem espaços nas pontas e normalizado (sem acento, minúsculo).
  // Se não for texto, vira '' e a busca fica inativa.
  const termo = normalizarTexto(termoBusca).trim();

  // `filter` já cria uma lista nova e não altera a original.
  return chamados.filter((chamado) => {
    if (filtrarStatus && chamado.status !== escolhas.status) return false;
    if (filtrarCategoria && chamado.categoria !== escolhas.categoria) {
      return false;
    }
    if (filtrarPrioridade && chamado.prioridade !== escolhas.prioridade) {
      return false;
    }
    if (termo !== '') {
      // `includes` compara texto puro (sem RegExp): ". * ( [ \" são literais.
      // Só título e descrição entram na busca; o chamado original não muda.
      const noTitulo = normalizarTexto(chamado.titulo).includes(termo);
      const naDescricao = normalizarTexto(chamado.descricao).includes(termo);
      if (!noTitulo && !naDescricao) return false;
    }
    return true;
  });
}
