import { describe, it, expect } from 'vitest';
import { CATEGORIAS, PRIORIDADES, Status } from '../domain/constantes';
import { criarChamado } from '../domain/modelo-chamado';
import type { Chamado } from '../domain/modelo-chamado';
import { criarRepositorioChamadosLocalStorage } from './repositorio-chamados-local-storage';

// Armazenamento em memória com a mesma interface do localStorage (sem mocks).
function criarArmazenamentoEmMemoria() {
  const dados = new Map<string, string>();
  return {
    getItem(chave: string): string | null {
      return dados.has(chave) ? (dados.get(chave) as string) : null;
    },
    setItem(chave: string, valor: unknown): void {
      dados.set(chave, String(valor));
    },
    removeItem(chave: string): void {
      dados.delete(chave);
    },
  };
}

// Gerador pseudoaleatório determinístico (mulberry32), para os casos serem reproduzíveis.
function criarGerador(semente: number): () => number {
  let estado = semente >>> 0;
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TEXTOS = [
  'Impressora sem toner',
  'Não consigo acessar o sistema',
  'Linha um\nlinha dois\ttabulada',
  'Acentuação: ção, ã, é, ü, ñ',
  'Aspas "duplas", \'simples\' e \\ barra',
  'Emoji 🙂 e caracteres especiais <>&',
  'x'.repeat(300),
];
const SOLICITANTES = ['Ana', 'Beatriz', 'José da Silva', 'Zoë'];
const AUTORES = ['Carlos', 'Diego', 'Ana', 'Beatriz'];

function escolher<T>(lista: readonly T[], aleatorio: () => number): T {
  return lista[Math.floor(aleatorio() * lista.length)];
}

// Data com milissegundos arbitrários (inclusive diferentes de zero).
function gerarData(aleatorio: () => number): Date {
  const base = Date.UTC(2020, 0, 1);
  return new Date(base + Math.floor(aleatorio() * 6 * 365 * 24 * 3600 * 1000));
}

// Gera um Chamado válido pelo domínio, com 0 ou mais comentários e status variado.
function gerarChamadoValido(indice: number): Chamado {
  const aleatorio = criarGerador(indice + 1);
  const resultado = criarChamado(
    {
      titulo: `Título ${indice} ${escolher(TEXTOS, aleatorio)}`,
      descricao: `${escolher(TEXTOS, aleatorio)} (${indice})`,
      categoria: escolher(CATEGORIAS, aleatorio),
      prioridade: escolher(PRIORIDADES, aleatorio),
      solicitante: escolher(SOLICITANTES, aleatorio),
    },
    gerarData(aleatorio),
  );
  expect(resultado.sucesso).toBe(true);

  const quantidadeDeComentarios = indice % 6; // 0 a 5, sempre inclui 0
  const comentarios = Array.from(
    { length: quantidadeDeComentarios },
    (_, i) => ({
      autor: escolher(AUTORES, aleatorio),
      texto: `Comentário ${i} ${escolher(TEXTOS, aleatorio)}`,
      data: gerarData(aleatorio),
    }),
  );

  const status = escolher(Object.values(Status), aleatorio);
  return {
    ...resultado.chamado!,
    status,
    responsavel: status === Status.ABERTO ? null : escolher(AUTORES, aleatorio),
    dataAtualizacao: gerarData(aleatorio),
    comentarios,
  };
}

const QUANTIDADE_DE_CASOS = 120;
const CASOS = Array.from({ length: QUANTIDADE_DE_CASOS }, (_, i) => [i]);

// Feature: dominio-e-dados, Property 15: Salvar e depois ler reproduz o Chamado original (propriedade de ida e volta)
// **Validates: Requirements 12.2, 12.3, 12.4**
describe('Property 15: ida e volta do repositório', () => {
  it('gera ao menos 100 casos, com e sem comentários', () => {
    const chamados = CASOS.map(([i]) => gerarChamadoValido(i));
    expect(chamados.length).toBeGreaterThanOrEqual(100);
    expect(chamados.some((c) => c.comentarios.length === 0)).toBe(true);
    expect(chamados.some((c) => c.comentarios.length > 0)).toBe(true);
  });

  it.each(CASOS)('caso %i: o Chamado lido é igual ao salvo', (indice) => {
    const original = gerarChamadoValido(indice);
    const copiaAntes = structuredClone(original);

    const armazenamento = criarArmazenamentoEmMemoria();
    const repositorio = criarRepositorioChamadosLocalStorage(armazenamento);
    const salvo = repositorio.salvar(original);

    const esperado = { ...copiaAntes, id: salvo.id };

    // Chamado devolvido ao salvar, lido por id, listado e lido por nova instância.
    const lidoPorId = repositorio.buscarPorId(salvo.id!)!;
    const lidoNaLista = repositorio.listarTodos();
    const lidoPorOutraInstancia = criarRepositorioChamadosLocalStorage(
      armazenamento,
    ).buscarPorId(salvo.id!);

    expect(salvo).toEqual(esperado);
    expect(lidoPorId).toEqual(esperado);
    expect(lidoNaLista).toEqual([esperado]);
    expect(lidoPorOutraInstancia).toEqual(esperado);

    // Datas são Date com o mesmo valor em milissegundos.
    expect(lidoPorId.dataCriacao).toBeInstanceOf(Date);
    expect(lidoPorId.dataCriacao.getTime()).toBe(
      original.dataCriacao.getTime(),
    );
    expect(lidoPorId.dataAtualizacao).toBeInstanceOf(Date);
    expect(lidoPorId.dataAtualizacao.getTime()).toBe(
      original.dataAtualizacao.getTime(),
    );

    // A ordem dos comentários e suas datas são preservadas.
    expect(lidoPorId.comentarios).toHaveLength(original.comentarios.length);
    original.comentarios.forEach((comentario, posicao) => {
      const lido = lidoPorId.comentarios[posicao];
      expect(lido.autor).toBe(comentario.autor);
      expect(lido.texto).toBe(comentario.texto);
      expect(lido.data).toBeInstanceOf(Date);
      expect(lido.data.getTime()).toBe(comentario.data.getTime());
    });

    // O Chamado original não foi alterado pelo salvamento.
    expect(original).toEqual(copiaAntes);
  });
});
