import { describe, it, expect } from 'vitest';
import { criarRepositorioChamadosLocalStorage } from './repositorio-chamados-local-storage.js';

// Armazenamento em memória com a mesma interface do localStorage (sem mocks).
function criarArmazenamentoEmMemoria() {
  const dados = new Map();
  return {
    getItem(chave) {
      return dados.has(chave) ? dados.get(chave) : null;
    },
    setItem(chave, valor) {
      dados.set(chave, String(valor));
    },
    removeItem(chave) {
      dados.delete(chave);
    },
  };
}

// Dados de um Chamado válido (sem id); o número varia o conteúdo entre salvamentos.
function dadosDeChamado(numero) {
  const data = new Date(Date.UTC(2024, 4, 10, 14, 30, 0) + numero * 60000);
  return {
    titulo: `Chamado número ${numero}`,
    descricao: `Descrição do chamado número ${numero}.`,
    categoria: 'Hardware',
    prioridade: 'Alta',
    status: 'Aberto',
    solicitante: 'Ana',
    responsavel: null,
    dataCriacao: data,
    dataAtualizacao: data,
    comentarios: [],
  };
}

const QUANTIDADES = [2, 3, 5, 10, 25, 50];
const REPETICOES = [1, 2, 3, 4, 5];
const MODOS = [
  ['mesma instância do repositório', false],
  ['nova instância por salvamento', true],
];

const CASOS = MODOS.flatMap(([modo, novaInstancia]) =>
  QUANTIDADES.flatMap((quantidade) =>
    REPETICOES.map((repeticao) => [modo, quantidade, repeticao, novaInstancia]),
  ),
);

// Feature: dominio-e-dados, Property 14: Salvar um Chamado sempre atribui um id diferente de todos os já armazenados
// **Validates: Requirements 11.5, 12.8**
describe('Property 14: ids únicos ao salvar', () => {
  it.each(CASOS)(
    '%s, %i chamados, repetição %i: todos os ids são diferentes',
    (_modo, quantidade, _repeticao, novaInstancia) => {
      const armazenamento = criarArmazenamentoEmMemoria();
      let repositorio = criarRepositorioChamadosLocalStorage(armazenamento);
      const ids = [];

      for (let i = 0; i < quantidade; i++) {
        if (novaInstancia) {
          repositorio = criarRepositorioChamadosLocalStorage(armazenamento);
        }
        ids.push(repositorio.salvar(dadosDeChamado(i)).id);
      }

      expect(ids).toHaveLength(quantidade);
      expect(new Set(ids).size).toBe(quantidade);

      // Os ids devolvidos são exatamente os armazenados.
      const armazenados = repositorio.listarTodos().map((c) => c.id);
      expect(armazenados).toEqual(ids);
    },
  );
});
