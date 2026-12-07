// Lista dos comentários de um chamado, em ordem cronológica.
// Todo texto entra no DOM por criarElemento (textContent), nunca por innerHTML.

import { criarElemento } from './elemento.js';
import { formatarDataHora } from './formatacao.js';

/** Texto mostrado quando o chamado ainda não tem comentários. */
const TEXTO_SEM_COMENTARIOS = 'Nenhum comentário ainda.';

/**
 * Cria a seção "Comentários" com autor, data formatada e texto de cada um.
 * Os comentários já são gravados em ordem cronológica (o novo vai ao fim da
 * lista), então a lista é mostrada na ordem em que está.
 * Sem comentários, mostra "Nenhum comentário ainda.".
 *
 * @param {import('../domain/modelo-chamado.js').Comentario[]} comentarios
 * @returns {HTMLElement}
 */
export function criarListaComentarios(comentarios) {
  const lista = Array.isArray(comentarios) ? comentarios : [];

  const secao = criarElemento('section', { classe: 'lista-comentarios' }, [
    criarElemento('h3', { texto: 'Comentários' }),
  ]);

  if (lista.length === 0) {
    secao.appendChild(
      criarElemento('p', {
        classe: 'mensagem-vazia',
        texto: TEXTO_SEM_COMENTARIOS,
      }),
    );
    return secao;
  }

  const ul = criarElemento('ul', { classe: 'comentarios' });
  for (const comentario of lista) {
    ul.appendChild(
      criarElemento('li', { classe: 'comentario' }, [
        criarElemento('p', { classe: 'comentario__cabecalho' }, [
          criarElemento('strong', {
            'data-campo': 'comentario-autor',
            texto: comentario.autor,
          }),
          ' · ',
          criarElemento('span', {
            'data-campo': 'comentario-data',
            texto: formatarDataHora(comentario.data),
          }),
        ]),
        // A classe "texto-multilinha" preserva as quebras de linha via CSS.
        criarElemento('p', {
          classe: 'texto-multilinha',
          'data-campo': 'comentario-texto',
          texto: comentario.texto,
        }),
      ]),
    );
  }
  secao.appendChild(ul);
  return secao;
}
