// Constantes do domínio do Painel de Chamados.
// Todas as comparações de perfil, status e ação devem usar estas constantes,
// nunca textos repetidos pelo código.

/** @typedef {'Solicitante' | 'Atendente'} Perfil */
/** @type {{ SOLICITANTE: 'Solicitante', ATENDENTE: 'Atendente' }} */
export const Perfil = { SOLICITANTE: 'Solicitante', ATENDENTE: 'Atendente' };

/** @typedef {'Aberto' | 'Em andamento' | 'Resolvido' | 'Fechado'} Status */
/** @type {{ ABERTO: Status, EM_ANDAMENTO: Status, RESOLVIDO: Status, FECHADO: Status }} */
export const Status = {
  ABERTO: 'Aberto',
  EM_ANDAMENTO: 'Em andamento',
  RESOLVIDO: 'Resolvido',
  FECHADO: 'Fechado',
};

/**
 * Ordem de avanço dos status usada pelas regras de status.
 * @type {Status[]}
 */
export const ORDEM_STATUS = [
  Status.ABERTO,
  Status.EM_ANDAMENTO,
  Status.RESOLVIDO,
  Status.FECHADO,
];

/** @typedef {'Hardware' | 'Software' | 'Rede' | 'Acesso' | 'Outros'} Categoria */
/** @type {Categoria[]} */
export const CATEGORIAS = ['Hardware', 'Software', 'Rede', 'Acesso', 'Outros'];

/** @typedef {'Baixa' | 'Média' | 'Alta' | 'Crítica'} Prioridade */
/** @type {Prioridade[]} */
export const PRIORIDADES = ['Baixa', 'Média', 'Alta', 'Crítica'];

/** @typedef {'assumir' | 'mudarStatus' | 'fechar'} Acao */
/** @type {{ ASSUMIR: Acao, MUDAR_STATUS: Acao, FECHAR: Acao }} */
export const Acao = {
  ASSUMIR: 'assumir',
  MUDAR_STATUS: 'mudarStatus',
  FECHAR: 'fechar',
};
