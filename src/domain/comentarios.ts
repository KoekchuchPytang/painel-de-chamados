// Comentários do Chamado.
// Função pura: não acessa DOM, localStorage nem o relógio do sistema.

import { Status } from './constantes.js';

/** @typedef {import('./modelo-chamado.js').Chamado} Chamado */

/**
 * @typedef {Object} ResultadoComentario
 * @property {boolean} sucesso
 * @property {Chamado} [chamado]   // novo objeto, presente somente quando sucesso === true
 * @property {string} [motivo]     // mensagem em português, presente somente quando sucesso === false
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
 * Indica se o valor é um texto com algum conteúdo além de espaços.
 * @param {unknown} valor
 * @returns {boolean}
 */
function temConteudo(valor) {
  return typeof valor === 'string' && valor.trim() !== '';
}

/**
 * Adiciona um comentário ao fim da lista de comentários do Chamado.
 * Qualquer perfil pode comentar, mas não em um Chamado Fechado.
 * Não muta `chamado`; em sucesso devolve um novo objeto, em recusa devolve o motivo.
 * Lança `Error` quando `dataAtual` é ausente ou inválida (erro de uso da função).
 *
 * @param {Chamado} chamado
 * @param {string} autor nome de quem comenta
 * @param {string} texto conteúdo do comentário (gravado sem espaços nas pontas)
 * @param {Date} dataAtual data do comentário e da última atualização
 * @returns {ResultadoComentario}
 */
export function adicionarComentario(chamado, autor, texto, dataAtual) {
  if (!ehDataValida(dataAtual)) {
    throw new Error('A data atual é obrigatória e deve ser uma data válida.');
  }

  if (!temConteudo(autor)) {
    return {
      sucesso: false,
      motivo: 'Para comentar, é necessário informar o autor.',
    };
  }

  if (!temConteudo(texto)) {
    return {
      sucesso: false,
      motivo: 'O comentário não pode ficar vazio.',
    };
  }

  if (chamado.status === Status.FECHADO) {
    return {
      sucesso: false,
      motivo: 'Um chamado Fechado não aceita novos comentários.',
    };
  }

  const comentario = {
    autor: autor.trim(),
    texto: texto.trim(),
    // Cópia, para o comentário não compartilhar a instância de Date recebida.
    data: new Date(dataAtual.getTime()),
  };

  return {
    sucesso: true,
    chamado: {
      ...chamado,
      // Nova lista: a original do chamado recebido não é alterada.
      comentarios: [...chamado.comentarios, comentario],
      dataAtualizacao: new Date(dataAtual.getTime()),
    },
  };
}
