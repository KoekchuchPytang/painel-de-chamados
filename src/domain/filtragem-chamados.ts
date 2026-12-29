// Filtragem de chamados por status, categoria e prioridade.
// Funções puras: sem DOM, sem localStorage e sem ler o relógio.

import { CATEGORIAS, PRIORIDADES, Status } from './constantes';
import type { Chamado } from './modelo-chamado';
import { normalizarTexto } from './normalizar-texto';

export type Filtros = {
  status: string; // um valor de Status, ou '' para "Todos"
  categoria: string; // um valor de CATEGORIAS, ou '' para "Todas"
  prioridade: string; // um valor de PRIORIDADES, ou '' para "Todas"
};

/** Filtros sem nenhuma seleção. Congelado para ninguém alterar por engano. */
export const FILTROS_VAZIOS: Readonly<Filtros> = Object.freeze({
  status: '',
  categoria: '',
  prioridade: '',
});

/**
 * Diz se um filtro está ativo, ou seja, se o valor pertence ao conjunto válido.
 * Valores fora do conjunto ('' , undefined, null, textos desconhecidos) contam como inativos.
 */
function filtroAtivo(
  valor: unknown,
  valoresValidos: readonly unknown[],
): boolean {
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
 */
export function filtrarChamados(
  chamados: Chamado[],
  filtros: Partial<Filtros> = FILTROS_VAZIOS,
  termoBusca: string = '',
): Chamado[] {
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
