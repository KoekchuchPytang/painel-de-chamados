// Sessão do Painel de Chamados: guarda qual usuário de demonstração está ativo.
// Todo acesso ao armazenamento do navegador para o usuário atual fica neste arquivo.

import { Perfil } from '../domain/constantes';
import type { Acao } from '../domain/constantes';
import { permiteAcao } from '../domain/permissoes';
import { LISTA_DE_USUARIOS } from './usuarios-demo';
import type { UsuarioDemo } from './usuarios-demo';

/** Chave própria da sessão. Guarda somente o nome do usuário atual, como texto puro. */
const CHAVE_USUARIO_ATUAL = 'painel-de-chamados:usuario-atual';

/** Usuário usado quando não há valor guardado válido: o primeiro Solicitante da lista. */
// A lista fixa sempre tem um Solicitante, por isso o `find` nunca devolve undefined aqui.
const USUARIO_PADRAO = LISTA_DE_USUARIOS.find(
  (usuario) => usuario.perfil === Perfil.SOLICITANTE,
) as Usuario;

export type Usuario = UsuarioDemo;

/** Operações da sessão do usuário atual. */
export type Sessao = {
  obterUsuarioAtual: () => Usuario;
  obterPerfilAtual: () => Perfil;
  podeExecutar: (acao: Acao) => boolean;
  selecionarUsuario: (nome: string) => void;
  aoMudarUsuario: (ouvinte: (usuario: Usuario) => void) => () => void;
};

/**
 * Procura um usuário da lista pelo nome exato (diferencia maiúsculas de minúsculas).
 */
function buscarUsuarioPorNome(nome: unknown): Usuario | undefined {
  return LISTA_DE_USUARIOS.find((usuario) => usuario.nome === nome);
}

/**
 * Cria uma sessão. Ao ser criada, lê o nome guardado no `armazenamento`; se ele estiver
 * ausente, vazio, não for o nome de um usuário da lista ou se a leitura falhar,
 * usa o primeiro Solicitante da lista.
 * O padrão de `armazenamento` é `globalThis.localStorage`.
 */
export function criarSessao(
  armazenamento: Pick<Storage, 'getItem' | 'setItem'> = globalThis.localStorage,
): Sessao {
  let usuarioAtual: Usuario = USUARIO_PADRAO;

  // Leitura inicial: qualquer falha é tratada como "sem valor guardado".
  try {
    const nomeGuardado = armazenamento.getItem(CHAVE_USUARIO_ATUAL);
    usuarioAtual = buscarUsuarioPorNome(nomeGuardado) ?? USUARIO_PADRAO;
  } catch {
    usuarioAtual = USUARIO_PADRAO;
  }

  const ouvintes: Array<(usuario: Usuario) => void> = [];

  function obterUsuarioAtual(): Usuario {
    return usuarioAtual;
  }

  /**
   * Define o usuário atual a partir do nome. Nome fora da lista é ignorado:
   * nada muda, nada é gravado e ninguém é notificado.
   */
  function selecionarUsuario(nome: string): void {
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
   * Devolve uma função que cancela o registro.
   */
  function aoMudarUsuario(ouvinte: (usuario: Usuario) => void): () => void {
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
   */
  function obterPerfilAtual(): Perfil {
    return obterUsuarioAtual().perfil;
  }

  /**
   * Indica se o usuário atual pode executar a ação. A regra fica em `permiteAcao`.
   */
  function podeExecutar(acao: Acao): boolean {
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
