// Modelo do Chamado e criação de um novo Chamado.
// Função pura: não acessa DOM, localStorage nem o relógio do sistema.

import { Status } from './constantes.js';
import { validarChamado } from './validacao-chamado.js';

/** @typedef {import('./constantes.js').Categoria} Categoria */
/** @typedef {import('./constantes.js').Prioridade} Prioridade */

/**
 * @typedef {Object} Comentario
 * @property {string} autor
 * @property {string} texto
 * @property {Date} data
 */

/**
 * @typedef {Object} Chamado
 * @property {string|null} id           // atribuído pelo repositório; null até ser salvo
 * @property {string} titulo
 * @property {string} descricao
 * @property {Categoria} categoria
 * @property {Prioridade} prioridade
 * @property {import('./constantes.js').Status} status
 * @property {string} solicitante       // nome do usuário atual no momento da criação
 * @property {string|null} responsavel
 * @property {Date} dataCriacao
 * @property {Date} dataAtualizacao
 * @property {Comentario[]} comentarios
 */

/**
 * @typedef {Object} DadosNovoChamado
 * @property {string} titulo
 * @property {string} descricao
 * @property {Categoria} categoria
 * @property {Prioridade} prioridade
 * @property {string} solicitante
 */

/**
 * @typedef {Object} Erro
 * @property {string} campo
 * @property {string} mensagem
 */

/**
 * @typedef {Object} ResultadoCriacao
 * @property {boolean} sucesso
 * @property {Chamado} [chamado]   // presente somente quando sucesso === true
 * @property {Erro[]} [erros]      // presente somente quando sucesso === false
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
 * Cria um novo Chamado a partir dos dados informados.
 * Não muta `dados` nem `dataAtual` e não lê o relógio do sistema.
 * Valida os campos com `validarChamado`; com erros, devolve `{ sucesso: false, erros }`.
 *
 * @param {DadosNovoChamado} dados
 * @param {Date} dataAtual data usada como criação e última atualização
 * @returns {ResultadoCriacao}
 */
export function criarChamado(dados, dataAtual) {
  const errosDeValidacao = validarChamado(dados);
  if (errosDeValidacao.length > 0) {
    return { sucesso: false, erros: errosDeValidacao };
  }

  if (!ehDataValida(dataAtual)) {
    return {
      sucesso: false,
      erros: [
        {
          campo: 'dataAtual',
          mensagem: 'A data atual é obrigatória e deve ser uma data válida.',
        },
      ],
    };
  }

  /** @type {Chamado} */
  const chamado = {
    id: null,
    titulo: dados.titulo.trim(),
    descricao: dados.descricao,
    categoria: dados.categoria,
    prioridade: dados.prioridade,
    status: Status.ABERTO,
    solicitante: dados.solicitante.trim(),
    responsavel: null,
    // Cópias, para o Chamado não compartilhar a mesma instância de Date recebida.
    dataCriacao: new Date(dataAtual.getTime()),
    dataAtualizacao: new Date(dataAtual.getTime()),
    comentarios: [],
  };

  return { sucesso: true, chamado };
}
