// Validação dos dados de um Chamado.
// Funções puras: não lançam exceção, não mutam a entrada e não acessam DOM nem localStorage.

import { CATEGORIAS, PRIORIDADES } from './constantes';

import type { DadosNovoChamado, Erro } from './modelo-chamado';

const TAMANHO_MINIMO_TITULO = 5;

/**
 * Indica se o valor está ausente (indefinido ou nulo).
 */
function estaAusente(valor: unknown): boolean {
  return valor === undefined || valor === null;
}

/**
 * Valida o título: obrigatório, texto e com ao menos 5 caracteres após `trim`.
 */
export function validarTitulo(titulo: unknown): Erro | null {
  if (estaAusente(titulo)) {
    return { campo: 'titulo', mensagem: 'O título é obrigatório.' };
  }
  if (typeof titulo !== 'string') {
    return { campo: 'titulo', mensagem: 'O título deve ser um texto.' };
  }
  const tamanho = titulo.trim().length;
  if (tamanho === 0) {
    return { campo: 'titulo', mensagem: 'O título é obrigatório.' };
  }
  if (tamanho < TAMANHO_MINIMO_TITULO) {
    return {
      campo: 'titulo',
      mensagem: `O título deve ter no mínimo ${TAMANHO_MINIMO_TITULO} caracteres.`,
    };
  }
  return null;
}

/**
 * Valida a descrição: obrigatória e texto. O `trim` remove espaços, tabs e quebras de linha.
 */
export function validarDescricao(descricao: unknown): Erro | null {
  if (estaAusente(descricao)) {
    return { campo: 'descricao', mensagem: 'A descrição é obrigatória.' };
  }
  if (typeof descricao !== 'string') {
    return { campo: 'descricao', mensagem: 'A descrição deve ser um texto.' };
  }
  if (descricao.trim().length === 0) {
    return { campo: 'descricao', mensagem: 'A descrição é obrigatória.' };
  }
  return null;
}

/**
 * Valida a categoria: deve ser idêntica a um valor de CATEGORIAS.
 */
export function validarCategoria(categoria: unknown): Erro | null {
  if (
    typeof categoria === 'string' &&
    (CATEGORIAS as readonly string[]).includes(categoria)
  ) {
    return null;
  }
  return {
    campo: 'categoria',
    mensagem: `A categoria é obrigatória e deve ser uma das opções: ${CATEGORIAS.join(', ')}.`,
  };
}

/**
 * Valida a prioridade: deve ser idêntica a um valor de PRIORIDADES.
 */
export function validarPrioridade(prioridade: unknown): Erro | null {
  if (
    typeof prioridade === 'string' &&
    (PRIORIDADES as readonly string[]).includes(prioridade)
  ) {
    return null;
  }
  return {
    campo: 'prioridade',
    mensagem: `A prioridade é obrigatória e deve ser uma das opções: ${PRIORIDADES.join(', ')}.`,
  };
}

/**
 * Valida o solicitante: texto com ao menos 1 caractere após `trim`.
 */
export function validarSolicitante(solicitante: unknown): Erro | null {
  if (typeof solicitante !== 'string' || solicitante.trim().length === 0) {
    return {
      campo: 'solicitante',
      mensagem: 'O solicitante é obrigatório e deve ser um texto não vazio.',
    };
  }
  return null;
}

/**
 * Valida todos os campos de um novo Chamado, sem parar no primeiro erro.
 * Devolve exatamente um erro por campo inválido; lista vazia quando tudo é válido.
 */
export function validarChamado(dados: DadosNovoChamado): Erro[] {
  // Dados ausentes ou que não são objeto são tratados como objeto sem campos.
  // O tipo Partial<Record<...>> permite ler os campos sem supor que existem.
  const origem: Partial<Record<string, unknown>> =
    dados !== null && typeof dados === 'object' ? dados : {};
  const { titulo, descricao, categoria, prioridade, solicitante } = origem;

  return [
    validarTitulo(titulo),
    validarDescricao(descricao),
    validarCategoria(categoria),
    validarPrioridade(prioridade),
    validarSolicitante(solicitante),
  ].filter((erro): erro is Erro => erro !== null);
}
