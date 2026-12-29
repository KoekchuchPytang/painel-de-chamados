// Contrato do repositório de Chamados.
// Este arquivo contém apenas documentação (JSDoc): não tem lógica nem acessa o localStorage.
// As implementações (por exemplo, em localStorage) ficam em arquivos próprios deste diretório.

/** @typedef {import('../domain/modelo-chamado.js').Chamado} Chamado */
/** @typedef {import('../domain/modelo-chamado.js').Comentario} Comentario */

/**
 * Contrato do repositório de Chamados. Qualquer implementação (localStorage, API no
 * futuro etc.) deve expor exatamente estas quatro operações.
 *
 * @typedef {Object} RepositorioChamados
 *
 * @property {() => Chamado[]} listarTodos
 *   Devolve todos os Chamados armazenados. Devolve uma lista vazia quando não há nenhum.
 *   @throws {Error} em falha de armazenamento (dados ilegíveis ou armazenamento indisponível).
 *
 * @property {(id: string) => Chamado|null} buscarPorId
 *   Devolve o Chamado com o id informado, ou `null` quando não existe nenhum com esse id.
 *   @throws {Error} em falha de armazenamento.
 *
 * @property {(dados: Omit<Chamado, 'id'>) => Chamado} salvar
 *   Atribui um novo id (diferente de todos os já armazenados), grava e devolve o
 *   Chamado completo, já com o id.
 *   @throws {Error} em falha de armazenamento.
 *
 * @property {(chamado: Chamado) => Chamado} atualizar
 *   Substitui a versão armazenada do Chamado (identificado por `chamado.id`) e devolve
 *   o Chamado atualizado.
 *   @throws {Error} "Chamado não encontrado" quando não existe Chamado com esse id.
 *   @throws {Error} em falha de armazenamento.
 */

export {};
