// Seletor de usuário: lista os usuários de demonstração e troca o usuário da sessão.
// Não há campo de texto, login nem senha: só se escolhe alguém da lista fixa.

import { LISTA_DE_USUARIOS } from '../session/usuarios-demo.js';
import { criarElemento } from './elemento.js';

/**
 * Cria o seletor de usuário (label + select).
 *
 * @param {{
 *   obterUsuarioAtual: () => import('../session/usuarios-demo.js').UsuarioDemo,
 *   selecionarUsuario: (nome: string) => void,
 *   aoMudarUsuario: (ouvinte: (usuario: import('../session/usuarios-demo.js').UsuarioDemo) => void) => () => void,
 * }} sessao sessão criada por `criarSessao`
 * @returns {{ elemento: HTMLElement, destruir: () => void }}
 *   `destruir` cancela a assinatura em `aoMudarUsuario`.
 */
export function criarSeletorUsuario(sessao) {
  const nomeAtual = sessao.obterUsuarioAtual().nome;

  // Uma opção por usuário, na ordem da lista: "Nome (Perfil)".
  // O valor da opção é o nome, que é o que a sessão espera receber.
  const opcoes = LISTA_DE_USUARIOS.map((usuario) =>
    criarElemento(
      'option',
      {
        value: usuario.nome,
        texto: `${usuario.nome} (${usuario.perfil})`,
        selected: usuario.nome === nomeAtual,
      },
      [],
    ),
  );

  const rotulo = criarElemento('label', { for: 'seletor-usuario' }, [
    'Usuário',
  ]);
  const select = criarElemento('select', { id: 'seletor-usuario' }, opcoes);
  const elemento = criarElemento('div', { classe: 'seletor-usuario' }, [
    rotulo,
    select,
  ]);

  // Ao trocar a opção, avisa a sessão uma única vez.
  select.addEventListener('change', () => {
    sessao.selecionarUsuario(select.value);
  });

  // Se o usuário mudar por outro caminho, o select acompanha a sessão.
  const cancelarAssinatura = sessao.aoMudarUsuario((usuario) => {
    select.value = usuario.nome;
  });

  return { elemento, destruir: cancelarAssinatura };
}
