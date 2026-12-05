// Sessão do Painel de Chamados: guarda qual usuário de demonstração está ativo.
// Todo acesso ao armazenamento do navegador para o usuário atual fica neste arquivo.

import { Perfil } from '../domain/constantes.js';
import { permiteAcao } from '../domain/permissoes.js';
import { LISTA_DE_USUARIOS } from './usuarios-demo.js';

/** Chave própria da sessão. Guarda somente o nome do usuário atual, como texto puro. */
const CHAVE_USUARIO_ATUAL = 'painel-de-chamados:usuario-atual';

/** Usuário usado quando não há valor guardado válido: o primeiro Solicitante da lista. */
const USUARIO_PADRAO = LISTA_DE_USUARIOS.find(
  (usuario) => usuario.perfil === Perfil.SOLICITANTE,
);

/**
 * @typedef {import('./usuarios-demo.js').UsuarioDemo} Usuario
 */

/**
 * Procura um usuário da lista pelo nome exato (diferencia maiúsculas de minúsculas).
 * @param {unknown} nome
 * @returns {Usuario | undefined}
 */
function buscarUsuarioPorNome(nome) {
  return LISTA_DE_USUARIOS.find((usuario) => usuario.nome === nome);
}

/**
 * Cria uma sessão. Ao ser criada, lê o nome guardado no `armazenamento`; se ele estiver
 * ausente, vazio, não for o nome de um usuário da lista ou se a leitura falhar,
 * usa o primeiro Solicitante da lista.
 *
 * @param {Pick<Storage, 'getItem' | 'setItem'>} [armazenamento] padrão: `globalThis.localStorage`
 * @returns {{
 *   obterUsuarioAtual: () => Usuario,
 *   obterPerfilAtual: () => Perfil,
 *   podeExecutar: (acao: import('../domain/constantes.js').Acao) => boolean,
 *   selecionarUsuario: (nome: string) => void,
 *   aoMudarUsuario: (ouvinte: (usuario: Usuario) => void) => () => void,
 * }}
 */
export function criarSessao(armazenamento = globalThis.localStorage) {
  /** @type {Usuario} */
  let usuarioAtual = USUARIO_PADRAO;

  // Leitura inicial: qualquer falha é tratada como "sem valor guardado".
  try {
    const nomeGuardado = armazenamento.getItem(CHAVE_USUARIO_ATUAL);
    usuarioAtual = buscarUsuarioPorNome(nomeGuardado) ?? USUARIO_PADRAO;
  } catch {
    usuarioAtual = USUARIO_PADRAO;
  }

  /** @type {Array<(usuario: Usuario) => void>} */
  const ouvintes = [];

  function obterUsuarioAtual() {
    return usuarioAtual;
  }

  /**
   * Define o usuário atual a partir do nome. Nome fora da lista é ignorado:
   * nada muda, nada é gravado e ninguém é notificado.
   * @param {string} nome
   */
  function selecionarUsuario(nome) {
    const usuario = buscarUsuarioPorNome(nome);
    if (usuario === undefined || usuario === usuarioAtual) {
      return;
    }

    usuarioAtual = usuario;

    // Falha ao gravar não impede o uso: o valor continua valendo em memória.
    try {
      armazenamento.setItem(CHAVE_USUARIO_ATUAL, usuario.nome);
    } catch {
      // Ignorado de propósito (Requirement 13.12).
    }

    // Copia da lista: um ouvinte que cancele o registro durante a notificação
    // não faz outro ouvinte ser pulado.
    for (const ouvinte of [...ouvintes]) {
      ouvinte(usuario);
    }
  }

  /**
   * Registra um ouvinte chamado a cada mudança de usuário.
   * @param {(usuario: Usuario) => void} ouvinte
   * @returns {() => void} função que cancela o registro
   */
  function aoMudarUsuario(ouvinte) {
    ouvintes.push(ouvinte);
    return () => {
      const posicao = ouvintes.indexOf(ouvinte);
      if (posicao !== -1) {
        ouvintes.splice(posicao, 1);
      }
    };
  }

  /**
   * Perfil do usuário atual. Não é guardado à parte: sempre vem do usuário atual.
   * @returns {Perfil}
   */
  function obterPerfilAtual() {
    return obterUsuarioAtual().perfil;
  }

  /**
   * Indica se o usuário atual pode executar a ação. A regra fica em `permiteAcao`.
   * @param {import('../domain/constantes.js').Acao} acao
   * @returns {boolean}
   */
  function podeExecutar(acao) {
    return permiteAcao(obterPerfilAtual(), acao);
  }

  return {
    obterUsuarioAtual,
    obterPerfilAtual,
    podeExecutar,
    selecionarUsuario,
    aoMudarUsuario,
  };
}
