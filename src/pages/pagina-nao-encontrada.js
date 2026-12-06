import { criarElemento } from '../components/elemento.js';
import { HASH_LISTA } from '../components/rotas.js';

/**
 * Página exibida quando o hash da URL não corresponde a nenhuma rota.
 * - Mostra a mensagem "Página não encontrada." e um link para a lista.
 * - Não recebe dependências: não consulta o repositório nem a sessão.
 *
 * @returns {{ elemento: HTMLElement, destruir: () => void }}
 */
export function criarPaginaNaoEncontrada() {
  const elemento = criarElemento(
    'section',
    { classe: 'pagina-nao-encontrada' },
    [
      criarElemento('h2', { texto: 'Página não encontrada.' }),
      criarElemento('a', { href: HASH_LISTA, texto: 'Voltar para a lista' }),
    ],
  );

  // Nada para cancelar: a página não se inscreve em nenhum evento.
  function destruir() {}

  return { elemento, destruir };
}
