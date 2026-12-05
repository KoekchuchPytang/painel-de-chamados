// Regras de status do Chamado.
// Funções puras: não acessam DOM, localStorage nem o relógio do sistema.

import { ORDEM_STATUS, Status } from './constantes.js';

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
 * Muda o Status de um Chamado para o próximo da ORDEM_STATUS.
 * Ao resolver (Em andamento para Resolvido), exige ao menos um comentário.
 * Não cobre a reabertura de um Chamado Resolvido.
 * Não muta `chamado`; em sucesso devolve um novo objeto, em recusa devolve o motivo.
 * Lança `Error` quando `dataAtual` é ausente ou inválida (erro de uso da função).
 *
 * @param {Chamado} chamado
 * @param {import('./constantes.js').Status} statusDestino
 * @param {Perfil} perfil  // ainda não usado: a checagem de permissão entra na tarefa 2.5
 * @param {Date} dataAtual data usada como última atualização
 * @returns {ResultadoTransicao}
 */
export function mudarStatus(chamado, statusDestino, perfil, dataAtual) {
  if (!ehDataValida(dataAtual)) {
    throw new Error('A data atual é obrigatória e deve ser uma data válida.');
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
 * A checagem de permissão (perfil) entra na tarefa 2.5.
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

  if (
    usuario === null ||
    typeof usuario !== 'object' ||
    typeof usuario.nome !== 'string' ||
    usuario.nome.trim() === ''
  ) {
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
