// Constantes do domínio do Painel de Chamados.
// Todas as comparações de perfil, status e ação devem usar estas constantes,
// nunca textos repetidos pelo código.

export const Perfil = {
  SOLICITANTE: 'Solicitante',
  ATENDENTE: 'Atendente',
} as const;
// União dos valores de Perfil: 'Solicitante' | 'Atendente'
export type Perfil = (typeof Perfil)[keyof typeof Perfil];

export const Status = {
  ABERTO: 'Aberto',
  EM_ANDAMENTO: 'Em andamento',
  RESOLVIDO: 'Resolvido',
  FECHADO: 'Fechado',
} as const;
// União dos valores de Status: 'Aberto' | 'Em andamento' | 'Resolvido' | 'Fechado'
export type Status = (typeof Status)[keyof typeof Status];

/** Ordem de avanço dos status usada pelas regras de status. */
export const ORDEM_STATUS = [
  Status.ABERTO,
  Status.EM_ANDAMENTO,
  Status.RESOLVIDO,
  Status.FECHADO,
] as const;

export const CATEGORIAS = [
  'Hardware',
  'Software',
  'Rede',
  'Acesso',
  'Outros',
] as const;
export type Categoria = (typeof CATEGORIAS)[number];

export const PRIORIDADES = ['Baixa', 'Média', 'Alta', 'Crítica'] as const;
export type Prioridade = (typeof PRIORIDADES)[number];

export const Acao = {
  ASSUMIR: 'assumir',
  MUDAR_STATUS: 'mudarStatus',
  FECHAR: 'fechar',
} as const;
// União dos valores de Acao: 'assumir' | 'mudarStatus' | 'fechar'
export type Acao = (typeof Acao)[keyof typeof Acao];
