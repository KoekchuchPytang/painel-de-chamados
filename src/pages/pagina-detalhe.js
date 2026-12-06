import { criarDetalheChamado } from '../components/detalhe-chamado.js';
import { criarElemento } from '../components/elemento.js';
import { HASH_LISTA } from '../components/rotas.js';

/**
 * @typedef {import('../services/repositorio-chamados.js').RepositorioChamados} RepositorioChamados
 * @typedef {ReturnType<typeof import('../session/sessao.js').criarSessao>} Sessao
 */

/**
 * Página de detalhe de um chamado (somente leitura e exibição).
 * - Lê o chamado do repositório exatamente 1 vez, dentro de try/catch.
 * - Chamado inexistente (`null`): mensagem "Chamado não encontrado.".
 * - Erro de leitura: alerta "Não foi possível carregar o chamado. Tente novamente.".
 * - Nos dois casos não mostra dados nem ações.
 * - Sempre mostra um link para a lista.
 * - A página tem três regiões: `regiaoDetalhe`, `regiaoAcoes` e `regiaoAvisos`.
 *   A região de ações fica vazia por enquanto (as ações de status vêm depois).
 *
 * @param {{ repositorio: RepositorioChamados, sessao: Sessao }} dependencias
 * @param {string} id id do chamado, já decodificado a partir do hash
 * @returns {{ elemento: HTMLElement, destruir: () => void }}
 */
export function criarPaginaDetalhe({ repositorio }, id) {
  const regiaoDetalhe = criarElemento('div', { classe: 'regiao-detalhe' });
  const regiaoAcoes = criarElemento('div', { classe: 'regiao-acoes' });
  const regiaoAvisos = criarElemento('div', { classe: 'regiao-avisos' });

  // Link para a lista aparece em qualquer resultado (achou, não achou ou erro).
  const linkLista = criarElemento('a', {
    href: HASH_LISTA,
    texto: 'Voltar para a lista',
  });

  // Única leitura do repositório.
  try {
    const chamado = repositorio.buscarPorId(id);

    if (chamado === null) {
      // Não existe chamado com esse id.
      regiaoDetalhe.append(
        criarElemento('p', {
          classe: 'mensagem-vazia',
          texto: 'Chamado não encontrado.',
        }),
      );
    } else {
      regiaoDetalhe.append(criarDetalheChamado(chamado));
    }
  } catch {
    // Falha de armazenamento: avisa sem mostrar dados nem ações.
    regiaoAvisos.append(
      criarElemento('p', {
        role: 'alert',
        texto: 'Não foi possível carregar o chamado. Tente novamente.',
      }),
    );
  }

  const elemento = criarElemento('section', { classe: 'pagina-detalhe' }, [
    linkLista,
    regiaoAvisos,
    regiaoDetalhe,
    regiaoAcoes,
  ]);

  // Nada para cancelar: por enquanto a página não se inscreve em eventos.
  function destruir() {}

  return { elemento, destruir };
}
