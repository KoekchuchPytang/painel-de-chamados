// Botões de ação de status do detalhe do chamado.
// O componente só decide QUAIS botões aparecer e avisa a página quando um é clicado.
// As regras de negócio (transições e permissões) ficam em src/domain.

import { Acao, Status } from '../domain/constantes.js';
import {
  assumirChamado,
  mudarStatus,
  reabrirChamado,
} from '../domain/regras-status.js';
import { criarElemento } from './elemento.js';

/** @typedef {import('../domain/modelo-chamado.js').Chamado} Chamado */
/** @typedef {import('../domain/constantes.js').Perfil} Perfil */
/** @typedef {import('../domain/regras-status.js').Usuario} Usuario */
/** @typedef {import('../domain/regras-status.js').ResultadoTransicao} ResultadoTransicao */

/**
 * Descritor de uma ação de status: liga o botão, a permissão, o status
 * exigido e a função do domínio que executa a ação.
 *
 * @typedef {Object} DescritorAcao
 * @property {string} id                 identificador (usado em data-acao)
 * @property {string} rotulo             texto do botão
 * @property {Acao} acaoDePermissao      argumento de podeExecutar
 * @property {Status} statusExigido      status em que o botão aparece
 * @property {(chamado: Chamado, usuario: Usuario, perfil: Perfil, dataAtual: Date) => ResultadoTransicao} executar
 */

/** Mensagem exibida no lugar dos botões quando o chamado está Fechado. */
const MENSAGEM_FECHADO =
  'Um chamado Fechado é definitivo e não pode mais ser alterado.';

/**
 * Tabela única das ações. A permissão é checada de novo dentro das funções do domínio.
 * @type {ReadonlyArray<DescritorAcao>}
 */
export const ACOES_DE_STATUS = [
  {
    id: 'assumir',
    rotulo: 'Assumir',
    acaoDePermissao: Acao.ASSUMIR,
    statusExigido: Status.ABERTO,
    executar: (chamado, usuario, _perfil, dataAtual) =>
      assumirChamado(chamado, usuario, dataAtual),
  },
  {
    id: 'avancar',
    rotulo: 'Avançar status',
    acaoDePermissao: Acao.MUDAR_STATUS,
    statusExigido: Status.EM_ANDAMENTO,
    executar: (chamado, _usuario, perfil, dataAtual) =>
      mudarStatus(chamado, Status.RESOLVIDO, perfil, dataAtual),
  },
  {
    id: 'reabrir',
    rotulo: 'Reabrir',
    acaoDePermissao: Acao.MUDAR_STATUS,
    statusExigido: Status.RESOLVIDO,
    executar: (chamado, _usuario, perfil, dataAtual) =>
      reabrirChamado(chamado, perfil, dataAtual),
  },
  {
    id: 'fechar',
    rotulo: 'Fechar',
    acaoDePermissao: Acao.FECHAR,
    statusExigido: Status.RESOLVIDO,
    executar: (chamado, _usuario, perfil, dataAtual) =>
      mudarStatus(chamado, Status.FECHADO, perfil, dataAtual),
  },
];

/**
 * Decide quais ações aparecem: o status do chamado precisa ser igual a
 * statusExigido E podeExecutar(acaoDePermissao) precisa ser verdadeiro.
 * Não tem regra de permissão própria. Fechado ou status desconhecido: lista vazia.
 *
 * @param {Status} status
 * @param {(acao: Acao) => boolean} podeExecutar normalmente sessao.podeExecutar
 * @returns {DescritorAcao[]} na ordem de ACOES_DE_STATUS
 */
export function definirAcoesVisiveis(status, podeExecutar) {
  return ACOES_DE_STATUS.filter(
    (acao) =>
      acao.statusExigido === status && podeExecutar(acao.acaoDePermissao),
  );
}

/**
 * Cria a região com os botões das ações visíveis e, para Fechado, a mensagem
 * de chamado definitivo. Ao clicar, chama aoAcionar(descritor).
 * Não chama o domínio: quem decide e executa é a página.
 *
 * @param {{
 *   chamado: Chamado,
 *   podeExecutar: (acao: Acao) => boolean,
 *   aoAcionar: (descritor: DescritorAcao) => void,
 * }} parametros
 * @returns {HTMLElement}
 */
export function criarAcoesStatus({ chamado, podeExecutar, aoAcionar }) {
  const regiao = criarElemento('div', { classe: 'acoes-status' });

  // Um botão por ação visível.
  for (const acao of definirAcoesVisiveis(chamado.status, podeExecutar)) {
    const botao = criarElemento('button', {
      type: 'button',
      'data-acao': acao.id,
      texto: acao.rotulo,
    });
    botao.addEventListener('click', () => aoAcionar(acao));
    regiao.appendChild(botao);
  }

  // Chamado Fechado não tem ações: mostra o aviso.
  if (chamado.status === Status.FECHADO) {
    regiao.appendChild(
      criarElemento('p', {
        classe: 'acoes-status__fechado',
        texto: MENSAGEM_FECHADO,
      }),
    );
  }

  return regiao;
}
