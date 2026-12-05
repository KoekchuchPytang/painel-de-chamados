// Usuários de demonstração do Painel de Chamados.
// A lista é fixa e congelada: a interface não consegue alterá-la.

import { Perfil } from '../domain/constantes.js';

/**
 * @typedef {Object} UsuarioDemo
 * @property {string} nome Nome do usuário (não vazio e único na lista).
 * @property {import('../domain/constantes.js').Perfil} perfil Perfil do usuário.
 */

/** @type {ReadonlyArray<Readonly<UsuarioDemo>>} */
export const LISTA_DE_USUARIOS = Object.freeze([
  Object.freeze({ nome: 'Ana', perfil: Perfil.SOLICITANTE }),
  Object.freeze({ nome: 'Carlos', perfil: Perfil.ATENDENTE }),
  Object.freeze({ nome: 'Beatriz', perfil: Perfil.SOLICITANTE }),
  Object.freeze({ nome: 'Diego', perfil: Perfil.ATENDENTE }),
]);
