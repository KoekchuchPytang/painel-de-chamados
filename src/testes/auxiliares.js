// Auxiliares usados só pelos testes (este arquivo não é um *.test.js).
// Evitam tocar o localStorage real e deixam os dados dos testes previsíveis.

import { Status } from '../domain/constantes.js';

/**
 * Cria um armazenamento em memória com a mesma interface mínima do localStorage.
 * Cada chamada devolve um armazenamento novo e vazio.
 *
 * @returns {{
 *   getItem: (chave: string) => string | null,
 *   setItem: (chave: string, valor: string) => void,
 *   removeItem: (chave: string) => void,
 * }}
 */
export function criarArmazenamentoEmMemoria() {
  // Map guarda os pares chave/valor enquanto o teste roda.
  const dados = new Map();

  return {
    // Como o localStorage, devolve null quando a chave não existe.
    getItem(chave) {
      return dados.has(chave) ? dados.get(chave) : null;
    },
    // Como o localStorage, converte o valor em texto ao gravar.
    setItem(chave, valor) {
      dados.set(chave, String(valor));
    },
    removeItem(chave) {
      dados.delete(chave);
    },
  };
}

/**
 * Monta um Chamado completo, com id e datas fixas, para usar nos testes.
 * Os campos informados em `sobrescritas` substituem os valores padrão.
 *
 * @param {Partial<import('../domain/modelo-chamado.js').Chamado>} [sobrescritas]
 * @returns {import('../domain/modelo-chamado.js').Chamado}
 */
export function criarChamadoDeTeste(sobrescritas = {}) {
  return {
    id: 'chamado-teste-1',
    titulo: 'Computador não liga',
    descricao: 'O computador da recepção não liga desde ontem.',
    categoria: 'Hardware',
    prioridade: 'Média',
    status: Status.ABERTO,
    solicitante: 'Ana',
    responsavel: null,
    dataCriacao: new Date('2025-03-10T12:00:00Z'),
    dataAtualizacao: new Date('2025-03-10T12:00:00Z'),
    comentarios: [],
    ...sobrescritas,
  };
}
