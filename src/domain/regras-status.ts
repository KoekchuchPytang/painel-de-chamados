// Regras de status do Chamado.
// Funções puras: não acessam DOM, localStorage nem o relógio do sistema.

import { Acao, ORDEM_STATUS, Perfil, Status } from './constantes.js';
import { permiteAcao } from './permissoes.js';

/** @typedef {import('./constantes.js').Perfil} Perfil */
/** @typedef {import('./modelo-chamado.js').Chamado} Chamado */

/**
 * @typedef {Object} ResultadoTransicao
 * @property {boolean} sucesso
 * @property {Chamado} [chamado]   // novo objeto, presente somente quando sucesso === true
 * @property {string} [motivo]     // mensagem em português, presente somente quando sucesso === false
 */

/**
 * @typedef {Object} Usuario
 * @property {string} nome
 * @property {Perfil} perfil
 */

/**
 * Indica se o valor é um Date com data válida.
 * @param {unknown} valor
 * @returns {boolean}
 */
function ehDataValida(valor) {
  return valor instanceof Date && !Number.isNaN(valor.getTime());
}

/**
 * Monta o motivo de recusa por falta de permissão.
 * @param {unknown} perfil
 * @param {string} descricaoAcao ação em português, ex.: "mudar o status"
 * @returns {string}
 */
function motivoSemPermissao(perfil, descricaoAcao) {
  if (perfil !== Perfil.SOLICITANTE && perfil !== Perfil.ATENDENTE) {
    return `Perfil inválido ou ausente. Informe "${Perfil.SOLICITANTE}" ou "${Perfil.ATENDENTE}" para ${descricaoAcao}.`;
  }
  return `Somente o ${Perfil.ATENDENTE} pode ${descricaoAcao}. O perfil informado é "${perfil}".`;
}

/**
 * Muda o Status de um Chamado para o próximo da ORDEM_STATUS.
 * Ao resolver (Em andamento para Resolvido), exige ao menos um comentário.
 * Não cobre a reabertura de um Chamado Resolvido.
 * Não muta `chamado`; em sucesso devolve um novo objeto, em recusa devolve o motivo.
 * A permissão do perfil é checada antes de qualquer regra de transição, de Fechado ou de comentário.
 * Lança `Error` quando `dataAtual` é ausente ou inválida (erro de uso da função).
 *
 * @param {Chamado} chamado
 * @param {import('./constantes.js').Status} statusDestino
 * @param {Perfil} perfil  somente o Atendente pode mudar o status ou fechar
 * @param {Date} dataAtual data usada como última atualização
 * @returns {ResultadoTransicao}
 */
export function mudarStatus(chamado, statusDestino, perfil, dataAtual) {
  if (!ehDataValida(dataAtual)) {
    throw new Error('A data atual é obrigatória e deve ser uma data válida.');
  }

  const acao =
    statusDestino === Status.FECHADO ? Acao.FECHAR : Acao.MUDAR_STATUS;
  if (!permiteAcao(perfil, acao)) {
    return {
      sucesso: false,
      motivo: motivoSemPermissao(
        perfil,
        acao === Acao.FECHAR ? 'fechar o chamado' : 'mudar o status do chamado',
      ),
    };
  }

  if (chamado.status === Status.FECHADO) {
    return {
      sucesso: false,
      motivo: 'Um chamado Fechado é definitivo e não pode mudar de status.',
    };
  }

  const proximoStatus = ORDEM_STATUS[ORDEM_STATUS.indexOf(chamado.status) + 1];
  if (
    ORDEM_STATUS.indexOf(chamado.status) === -1 ||
    statusDestino !== proximoStatus
  ) {
    return {
      sucesso: false,
      motivo: `Não é possível mudar o chamado de "${chamado.status}" para "${statusDestino}". O próximo status permitido é "${proximoStatus}".`,
    };
  }

  if (
    chamado.status === Status.EM_ANDAMENTO &&
    statusDestino === Status.RESOLVIDO
  ) {
    const comentarios = Array.isArray(chamado.comentarios)
      ? chamado.comentarios
      : [];
    if (comentarios.length === 0) {
      return {
        sucesso: false,
        motivo: 'Para resolver o chamado, é necessário ao menos um comentário.',
      };
    }
  }

  return {
    sucesso: true,
    chamado: {
      ...chamado,
      status: statusDestino,
      // Cópia, para o Chamado não compartilhar a mesma instância de Date recebida.
      dataAtualizacao: new Date(dataAtual.getTime()),
    },
  };
}

/**
 * Assume um Chamado Aberto: o Status passa para Em andamento e o responsável
 * passa a ser o nome do usuário informado.
 * Não muta `chamado` nem `usuario`; em sucesso devolve um novo objeto, em recusa devolve o motivo.
 * Lança `Error` quando `dataAtual` é ausente ou inválida (erro de uso da função).
 * O perfil vem somente de `usuario.perfil` e é checado antes das demais regras.
 *
 * @param {Chamado} chamado
 * @param {Usuario} usuario quem assume o Chamado
 * @param {Date} dataAtual data usada como última atualização
 * @returns {ResultadoTransicao}
 */
export function assumirChamado(chamado, usuario, dataAtual) {
  if (!ehDataValida(dataAtual)) {
    throw new Error('A data atual é obrigatória e deve ser uma data válida.');
  }

  if (usuario === null || typeof usuario !== 'object') {
    return {
      sucesso: false,
      motivo:
        'Para assumir o chamado, é necessário informar um usuário com nome válido.',
    };
  }

  if (!permiteAcao(usuario.perfil, Acao.ASSUMIR)) {
    return {
      sucesso: false,
      motivo: motivoSemPermissao(usuario.perfil, 'assumir o chamado'),
    };
  }

  if (typeof usuario.nome !== 'string' || usuario.nome.trim() === '') {
    return {
      sucesso: false,
      motivo:
        'Para assumir o chamado, é necessário informar um usuário com nome válido.',
    };
  }

  if (chamado.status !== Status.ABERTO) {
    return {
      sucesso: false,
      motivo: `Somente um chamado Aberto pode ser assumido. O chamado está "${chamado.status}".`,
    };
  }

  return {
    sucesso: true,
    chamado: {
      ...chamado,
      status: Status.EM_ANDAMENTO,
      responsavel: usuario.nome.trim(),
      // Cópia, para o Chamado não compartilhar a mesma instância de Date recebida.
      dataAtualizacao: new Date(dataAtual.getTime()),
    },
  };
}

/**
 * Reabre um Chamado Resolvido: o Status volta para Em andamento.
 * O responsável, os comentários e a data de criação são preservados.
 * Não consulta os comentários. Um Chamado Fechado nunca é reaberto.
 * Não muta `chamado`; em sucesso devolve um novo objeto, em recusa devolve o motivo.
 * Lança `Error` quando `dataAtual` é ausente ou inválida (erro de uso da função).
 * A permissão do perfil é checada antes das regras de Fechado e de status.
 *
 * @param {Chamado} chamado
 * @param {Perfil} perfil  somente o Atendente pode reabrir
 * @param {Date} dataAtual data usada como última atualização
 * @returns {ResultadoTransicao}
 */
export function reabrirChamado(chamado, perfil, dataAtual) {
  if (!ehDataValida(dataAtual)) {
    throw new Error('A data atual é obrigatória e deve ser uma data válida.');
  }

  if (!permiteAcao(perfil, Acao.MUDAR_STATUS)) {
    return {
      sucesso: false,
      motivo: motivoSemPermissao(perfil, 'reabrir o chamado'),
    };
  }

  if (chamado.status === Status.FECHADO) {
    return {
      sucesso: false,
      motivo: 'Um chamado Fechado nunca é reaberto.',
    };
  }

  if (chamado.status !== Status.RESOLVIDO) {
    return {
      sucesso: false,
      motivo: `Somente um chamado Resolvido pode ser reaberto. O chamado está "${chamado.status}".`,
    };
  }

  return {
    sucesso: true,
    chamado: {
      ...chamado,
      status: Status.EM_ANDAMENTO,
      // Cópia, para o Chamado não compartilhar a mesma instância de Date recebida.
      dataAtualizacao: new Date(dataAtual.getTime()),
    },
  };
}
