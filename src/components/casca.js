// Casca da aplicação: estrutura fixa presente em todas as rotas.
// O header tem título, navegação, seletor de usuário e a mensagem de perfil.
// O main (um só) recebe a página escolhida pelo roteador.

import { Perfil } from '../domain/constantes.js';
import { criarElemento } from './elemento.js';
import { HASH_LISTA, HASH_NOVO, HASH_RESUMO } from './rotas.js';
import { criarSeletorUsuario } from './seletor-usuario.js';

/** Texto mostrado somente enquanto o perfil atual é Solicitante. */
const MENSAGEM_SOLICITANTE =
  'Como Solicitante, você não pode assumir, mudar o status nem fechar chamados.';

/**
 * Cria a casca da aplicação.
 *
 * @param {{ sessao: ReturnType<typeof import('../session/sessao.js').criarSessao> }} parametros
 * @returns {{ elemento: HTMLElement, areaPrincipal: HTMLElement, destruir: () => void }}
 *   `areaPrincipal` é o `<main id="conteudo">`, onde o roteador coloca a página.
 *   `destruir` cancela a assinatura do seletor e a da mensagem de perfil.
 */
export function criarCasca({ sessao }) {
  const seletor = criarSeletorUsuario(sessao);

  // Área da mensagem de perfil. O parágrafo só existe quando o perfil é Solicitante.
  const areaMensagem = criarElemento('div', { classe: 'mensagem-perfil' }, []);

  /** Mostra ou remove a mensagem conforme o perfil atual. */
  function atualizarMensagem() {
    if (sessao.obterPerfilAtual() === Perfil.SOLICITANTE) {
      areaMensagem.replaceChildren(
        criarElemento('p', { texto: MENSAGEM_SOLICITANTE }, []),
      );
    } else {
      areaMensagem.replaceChildren();
    }
  }

  // Estado inicial e atualização a cada troca de usuário.
  atualizarMensagem();
  const cancelarMensagem = sessao.aoMudarUsuario(atualizarMensagem);

  const navegacao = criarElemento('nav', { 'aria-label': 'Principal' }, [
    criarElemento('a', { href: HASH_LISTA, texto: 'Chamados' }, []),
    criarElemento('a', { href: HASH_NOVO, texto: 'Novo chamado' }, []),
    criarElemento('a', { href: HASH_RESUMO, texto: 'Resumo' }, []),
  ]);

  const cabecalho = criarElemento('header', { classe: 'cabecalho' }, [
    criarElemento('h1', { texto: 'Painel de Chamados' }, []),
    navegacao,
    seletor.elemento,
    areaMensagem,
  ]);

  const areaPrincipal = criarElemento('main', { id: 'conteudo' }, []);

  const elemento = criarElemento('div', { classe: 'casca' }, [
    cabecalho,
    areaPrincipal,
  ]);

  function destruir() {
    seletor.destruir();
    cancelarMensagem();
  }

  return { elemento, areaPrincipal, destruir };
}
