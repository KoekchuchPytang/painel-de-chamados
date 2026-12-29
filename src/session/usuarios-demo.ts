// Usuários de demonstração do Painel de Chamados.
// A lista é fixa e congelada: a interface não consegue alterá-la.

import { Perfil } from '../domain/constantes';

export type UsuarioDemo = {
  nome: string; // nome do usuário (não vazio e único na lista)
  perfil: Perfil; // perfil do usuário
};

export const LISTA_DE_USUARIOS: ReadonlyArray<Readonly<UsuarioDemo>> =
  Object.freeze([
    Object.freeze({ nome: 'Ana', perfil: Perfil.SOLICITANTE }),
    Object.freeze({ nome: 'Carlos', perfil: Perfil.ATENDENTE }),
    Object.freeze({ nome: 'Beatriz', perfil: Perfil.SOLICITANTE }),
    Object.freeze({ nome: 'Diego', perfil: Perfil.ATENDENTE }),
  ]);
