// Comentários do Chamado.
// Função pura: não acessa DOM, localStorage nem o relógio do sistema.

import { Status } from './constantes';
import type { Chamado } from './modelo-chamado';

export type ResultadoComentario = {
  sucesso: boolean;
  chamado?: Chamado; // novo objeto, presente somente quando sucesso === true
  motivo?: string; // mensagem em português, presente somente quando sucesso === false
};

/**
 * Indica se o valor é um Date com data válida.
 */
function ehDataValida(valor: unknown): valor is Date {
  return valor instanceof Date && !Number.isNaN(valor.getTime());
}

/**
 * Indica se o valor é um texto com algum conteúdo além de espaços.
 */
function temConteudo(valor: unknown): valor is string {
  return typeof valor === 'string' && valor.trim() !== '';
}

/**
 * Adiciona um comentário ao fim da lista de comentários do Chamado.
 * Qualquer perfil pode comentar, mas não em um Chamado Fechado.
 * Não muta `chamado`; em sucesso devolve um novo objeto, em recusa devolve o motivo.
 * Lança `Error` quando `dataAtual` é ausente ou inválida (erro de uso da função).
 *
 * `autor` é o nome de quem comenta; `texto` é gravado sem espaços nas pontas;
 * `dataAtual` é a data do comentário e da última atualização.
 */
export function adicionarComentario(
  chamado: Chamado,
  autor: string,
  texto: string,
  dataAtual: Date,
): ResultadoComentario {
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
