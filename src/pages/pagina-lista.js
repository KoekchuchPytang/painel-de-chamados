import { criarElemento } from '../components/elemento.js';
import { criarListaChamados } from '../components/lista-chamados.js';
import { HASH_NOVO } from '../components/rotas.js';

/**
 * @typedef {import('../services/repositorio-chamados.js').RepositorioChamados} RepositorioChamados
 * @typedef {ReturnType<typeof import('../session/sessao.js').criarSessao>} Sessao
 */

/**
 * Página da lista de chamados (ainda sem filtros, busca e ordenação).
 * - Lê os chamados do repositório exatamente 1 vez.
 * - Mostra o contador, a lista de cards na ordem do repositório,
 *   a mensagem de "nenhum chamado" ou a mensagem de erro de leitura.
 * - Não depende do usuário atual, então não assina a sessão.
 *
 * @param {{ repositorio: RepositorioChamados, sessao: Sessao }} dependencias
 *   `sessao` faz parte do contrato comum das páginas, mas esta página não a usa.
 * @returns {{ elemento: HTMLElement, destruir: () => void }}
 */
export function criarPaginaLista({ repositorio }) {
  const titulo = criarElemento('h2', { texto: 'Chamados' });

  // Região onde ficam o contador, os cards ou as mensagens.
  const regiaoResultados = criarElemento('div', { classe: 'resultados' });

  // Única leitura do repositório. Se falhar, mostramos só o aviso de erro.
  try {
    const chamados = repositorio.listarTodos();
    regiaoResultados.replaceChildren(...montarResultados(chamados));
  } catch {
    regiaoResultados.replaceChildren(
      criarElemento('p', {
        role: 'alert',
        texto: 'Não foi possível carregar os chamados. Tente novamente.',
      }),
    );
  }

  const elemento = criarElemento('section', { classe: 'pagina-lista' }, [
    titulo,
    regiaoResultados,
  ]);

  // Nada para cancelar: a página não se inscreve em nenhum evento.
  function destruir() {}

  return { elemento, destruir };
}

/**
 * Monta os elementos da região de resultados para uma lista de chamados.
 * @param {Array<import('../domain/modelo-chamado.js').Chamado>} chamados
 * @returns {HTMLElement[]}
 */
function montarResultados(chamados) {
  // O número mostrado é sempre o de cards exibidos.
  const quantidade = chamados.length;
  const textoContador =
    quantidade === 1 ? '1 chamado' : `${quantidade} chamados`;
  // aria-live="polite" faz leitores de tela avisarem quando o número mudar.
  const contador = criarElemento('p', {
    classe: 'contador',
    'aria-live': 'polite',
    texto: textoContador,
  });

  if (quantidade === 0) {
    const mensagemVazia = criarElemento('p', {
      classe: 'mensagem-vazia',
      texto: 'Nenhum chamado cadastrado.',
    });
    const linkNovo = criarElemento('a', {
      href: HASH_NOVO,
      texto: 'Criar um chamado',
    });
    return [contador, mensagemVazia, linkNovo];
  }

  return [contador, criarListaChamados(chamados)];
}
