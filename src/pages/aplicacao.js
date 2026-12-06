import { criarCasca } from '../components/casca.js';
import { iniciarRoteador } from './roteador.js';

/**
 * @typedef {import('../services/repositorio-chamados.js').RepositorioChamados} RepositorioChamados
 * @typedef {ReturnType<typeof import('../session/sessao.js').criarSessao>} Sessao
 */

/**
 * Monta a aplicação dentro de `raiz` (#app): casca + roteador.
 * Existe como função própria para que a ligação seja testável;
 * o main.js só a chama com as instâncias reais.
 *
 * @param {{
 *   raiz: HTMLElement,
 *   repositorio: RepositorioChamados,
 *   sessao: Sessao,
 *   obterDataAtual?: () => Date,
 *   janela?: Window
 * }} parametros
 * @returns {{ parar: () => void }}
 */
export function montarAplicacao({
  raiz,
  repositorio,
  sessao,
  obterDataAtual = () => new Date(),
  janela = window,
}) {
  // Navegar = trocar o hash da URL; o roteador reage ao evento hashchange.
  const navegar = (hash) => {
    janela.location.hash = hash;
  };

  // A casca é a estrutura fixa (cabeçalho + área principal).
  const casca = criarCasca({ sessao });
  raiz.replaceChildren(casca.elemento);

  // O roteador desenha a página da rota atual dentro da área principal.
  const roteador = iniciarRoteador({
    areaPrincipal: casca.areaPrincipal,
    dependencias: { repositorio, sessao, obterDataAtual, navegar },
    janela,
  });

  // Encerra o roteador (e a página atual) e depois a casca.
  function parar() {
    roteador.parar();
    casca.destruir();
  }

  return { parar };
}
