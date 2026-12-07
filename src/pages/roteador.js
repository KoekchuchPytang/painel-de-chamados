import { interpretarHash } from '../components/rotas.js';
import { criarPaginaDetalhe } from './pagina-detalhe.js';
import { criarPaginaLista } from './pagina-lista.js';
import { criarPaginaNaoEncontrada } from './pagina-nao-encontrada.js';
import { criarPaginaNovo } from './pagina-novo.js';
import { criarPaginaResumo } from './pagina-resumo.js';

/**
 * Cria a página que corresponde a uma rota.
 *
 * Existem as páginas "lista", "novo", "resumo", "detalhe" e "não encontrada".
 * A página de detalhe recebe o id da rota como segundo argumento.
 * Qualquer outra rota cai em "não encontrada".
 *
 * @param {import('../components/rotas.js').Rota} rota
 * @param {object} dependencias repositório, sessão etc., repassados às páginas
 * @returns {{ elemento: HTMLElement, destruir: () => void }}
 */
function criarPaginaDaRota(rota, dependencias) {
  if (rota.tipo === 'lista') {
    return criarPaginaLista(dependencias);
  }
  if (rota.tipo === 'novo') {
    return criarPaginaNovo(dependencias);
  }
  if (rota.tipo === 'resumo') {
    return criarPaginaResumo(dependencias);
  }
  if (rota.tipo === 'detalhe') {
    // O id já vem decodificado em `rota.id` (ver interpretarHash).
    return criarPaginaDetalhe(dependencias, rota.id);
  }
  return criarPaginaNaoEncontrada();
}

/**
 * Liga o hash da URL às páginas.
 * Em cada renderização: lê o hash, interpreta, destrói a página anterior,
 * cria a página da rota e a coloca como único filho da área principal.
 * Renderiza ao iniciar e a cada evento `hashchange`.
 *
 * @param {{ areaPrincipal: HTMLElement, dependencias: object, janela?: Window }} parametros
 * @returns {{ renderizar: () => void, parar: () => void }}
 *   `renderizar` é usado nos testes; `parar` remove o ouvinte e destrói a página atual.
 */
export function iniciarRoteador({
  areaPrincipal,
  dependencias,
  janela = window,
}) {
  // Página que está na tela agora (null enquanto nada foi renderizado).
  let paginaAtual = null;

  function renderizar() {
    const rota = interpretarHash(janela.location.hash);

    // Cancela as inscrições da página anterior antes de criar a nova.
    if (paginaAtual) {
      paginaAtual.destruir();
      paginaAtual = null;
    }

    try {
      paginaAtual = criarPaginaDaRota(rota, dependencias);
    } catch {
      // Erro inesperado: mostra "não encontrada" em vez de uma tela vazia.
      paginaAtual = criarPaginaNaoEncontrada();
    }

    // replaceChildren garante que a área tenha exatamente uma página.
    areaPrincipal.replaceChildren(paginaAtual.elemento);
  }

  // Sempre que o hash muda, desenhamos a página da nova rota.
  janela.addEventListener('hashchange', renderizar);

  // Hash já presente na URL ao abrir a aplicação.
  renderizar();

  function parar() {
    janela.removeEventListener('hashchange', renderizar);
    if (paginaAtual) {
      paginaAtual.destruir();
      paginaAtual = null;
    }
  }

  return { renderizar, parar };
}
