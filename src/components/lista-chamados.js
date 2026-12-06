import { criarCardChamado } from './card-chamado.js';
import { criarElemento } from './elemento.js';

/**
 * Lista de chamados: <ul class="lista-chamados"> com um <li> por Chamado,
 * na mesma ordem em que foram recebidos.
 * Não decide estados vazios: com lista vazia, devolve um <ul> sem itens
 * (quem mostra "Nenhum chamado..." é a página).
 * @param {Array<import('../domain/modelo-chamado.js').Chamado>} chamados
 * @returns {HTMLElement}
 */
export function criarListaChamados(chamados) {
  // Cada chamado vira um <li> que contém o seu card.
  const itens = chamados.map((chamado) =>
    criarElemento('li', { classe: 'lista-item' }, [criarCardChamado(chamado)]),
  );

  return criarElemento('ul', { classe: 'lista-chamados' }, itens);
}
