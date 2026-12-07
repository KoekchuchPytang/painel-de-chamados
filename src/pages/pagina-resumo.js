import {
  criarBadgePrioridade,
  criarBadgeStatus,
} from '../components/badges.js';
import { criarElemento } from '../components/elemento.js';
import { ORDEM_STATUS, PRIORIDADES } from '../domain/constantes.js';
import { resumirChamados } from '../domain/resumo-chamados.js';

/**
 * @typedef {import('../services/repositorio-chamados.js').RepositorioChamados} RepositorioChamados
 */

/**
 * Monta um grupo de contadores: um título e uma linha por valor,
 * com o badge existente e a quantidade.
 * @param {string} titulo
 * @param {string[]} valores chaves na ordem em que devem aparecer
 * @param {Record<string, number>} contagens
 * @param {(valor: string) => HTMLElement} criarBadge
 * @returns {HTMLElement}
 */
function montarGrupo(titulo, valores, contagens, criarBadge) {
  const linhas = valores.map((valor) =>
    criarElemento('li', { classe: 'contador-resumo' }, [
      criarBadge(valor),
      criarElemento('span', {
        classe: 'quantidade-resumo',
        texto: String(contagens[valor]),
      }),
    ]),
  );
  return criarElemento('section', { classe: 'grupo-resumo' }, [
    criarElemento('h3', { texto: titulo }),
    criarElemento('ul', { classe: 'lista-resumo' }, linhas),
  ]);
}

/**
 * Página de resumo: total de chamados e contadores por status e por prioridade.
 * - Lê os chamados do repositório uma única vez.
 * - Em erro de leitura mostra só o alerta, como a página de lista.
 * - Não assina a sessão, então não há nada a cancelar em `destruir`.
 *
 * @param {{ repositorio: RepositorioChamados }} dependencias
 * @returns {{ elemento: HTMLElement, destruir: () => void }}
 */
export function criarPaginaResumo({ repositorio }) {
  const elemento = criarElemento('section', { classe: 'pagina-resumo' }, [
    criarElemento('h2', { texto: 'Resumo' }),
  ]);

  let chamados;
  try {
    chamados = repositorio.listarTodos();
  } catch {
    elemento.append(
      criarElemento('p', {
        role: 'alert',
        texto: 'Não foi possível carregar os chamados. Tente novamente.',
      }),
    );
    return { elemento, destruir() {} };
  }

  const resumo = resumirChamados(chamados);

  elemento.append(
    criarElemento('p', {
      classe: 'total-resumo',
      texto: `Total de chamados: ${resumo.total}`,
    }),
    montarGrupo('Por status', ORDEM_STATUS, resumo.porStatus, criarBadgeStatus),
    montarGrupo(
      'Por prioridade',
      PRIORIDADES,
      resumo.porPrioridade,
      criarBadgePrioridade,
    ),
  );

  return { elemento, destruir() {} };
}
