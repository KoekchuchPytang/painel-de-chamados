// Contrato do repositório de Chamados.
// Este arquivo contém apenas tipos: não tem lógica nem acessa o localStorage.
// As implementações (por exemplo, em localStorage) ficam em arquivos próprios deste diretório.
import type { Chamado } from '../domain/modelo-chamado';

/**
 * Contrato do repositório de Chamados. Qualquer implementação (localStorage, API no
 * futuro etc.) deve expor exatamente estas quatro operações.
 * Todas lançam `Error` em falha de armazenamento (dados ilegíveis ou armazenamento indisponível).
 */
export type RepositorioChamados = {
  /** Devolve todos os Chamados armazenados. Devolve uma lista vazia quando não há nenhum. */
  listarTodos: () => Chamado[];

  /** Devolve o Chamado com o id informado, ou `null` quando não existe nenhum com esse id. */
  buscarPorId: (id: string) => Chamado | null;

  /**
   * Atribui um novo id (diferente de todos os já armazenados), grava e devolve o
   * Chamado completo, já com o id.
   */
  salvar: (dados: Omit<Chamado, 'id'>) => Chamado;

  /**
   * Substitui a versão armazenada do Chamado (identificado por `chamado.id`) e devolve
   * o Chamado atualizado. Lança `Error` "Chamado não encontrado" quando não existe
   * Chamado com esse id.
   */
  atualizar: (chamado: Chamado) => Chamado;
};
