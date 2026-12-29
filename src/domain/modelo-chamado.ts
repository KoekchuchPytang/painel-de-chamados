// Modelo do Chamado e criação de um novo Chamado.
// Função pura: não acessa DOM, localStorage nem o relógio do sistema.

import { Status } from './constantes';
import type { Categoria, Prioridade } from './constantes';
import { validarChamado } from './validacao-chamado';

export type Comentario = {
  autor: string;
  texto: string;
  data: Date;
};

export type Chamado = {
  id: string | null; // atribuído pelo repositório; null até ser salvo
  titulo: string;
  descricao: string;
  categoria: Categoria;
  prioridade: Prioridade;
  status: Status;
  solicitante: string; // nome do usuário atual no momento da criação
  responsavel: string | null;
  dataCriacao: Date;
  dataAtualizacao: Date;
  comentarios: Comentario[];
};

export type DadosNovoChamado = {
  titulo: string;
  descricao: string;
  categoria: Categoria;
  prioridade: Prioridade;
  solicitante: string;
};

export type Erro = {
  campo: string;
  mensagem: string;
};

export type ResultadoCriacao = {
  sucesso: boolean;
  chamado?: Chamado; // presente somente quando sucesso === true
  erros?: Erro[]; // presente somente quando sucesso === false
};

/**
 * Indica se o valor é um Date com data válida.
 */
function ehDataValida(valor: unknown): valor is Date {
  return valor instanceof Date && !Number.isNaN(valor.getTime());
}

/**
 * Cria um novo Chamado a partir dos dados informados.
 * Não muta `dados` nem `dataAtual` e não lê o relógio do sistema.
 * Valida os campos com `validarChamado`; com erros, devolve `{ sucesso: false, erros }`.
 *
 * `dataAtual` é a data usada como criação e última atualização.
 */
export function criarChamado(
  dados: DadosNovoChamado,
  dataAtual: Date,
): ResultadoCriacao {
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

  const chamado: Chamado = {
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
