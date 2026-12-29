// Implementação do repositório de Chamados sobre o localStorage.
// O contrato está documentado em repositorio-chamados.ts.
// A coleção completa fica em JSON sob uma única chave; datas são gravadas em ISO 8601.

import type { Chamado, Comentario } from '../domain/modelo-chamado';
import type { RepositorioChamados } from './repositorio-chamados';

/** Interface mínima de armazenamento (compatível com `localStorage`). */
export type Armazenamento = {
  getItem: (chave: string) => string | null;
  setItem: (chave: string, valor: string) => void;
  removeItem: (chave: string) => void;
};

// Formato gravado no JSON: igual ao Chamado, mas com as datas em texto ISO 8601.
type ComentarioSerializado = Omit<Comentario, 'data'> & { data: string };
type ChamadoSerializado = Omit<
  Chamado,
  'dataCriacao' | 'dataAtualizacao' | 'comentarios'
> & {
  dataCriacao: string;
  dataAtualizacao: string;
  comentarios: ComentarioSerializado[];
};

export const CHAVE_CHAMADOS = 'painel-de-chamados:chamados';

/**
 * Converte um Chamado em objeto serializável (datas em ISO 8601).
 */
function serializarChamado(chamado: Chamado): ChamadoSerializado {
  return {
    ...chamado,
    dataCriacao: chamado.dataCriacao.toISOString(),
    dataAtualizacao: chamado.dataAtualizacao.toISOString(),
    comentarios: chamado.comentarios.map((comentario) => ({
      ...comentario,
      data: comentario.data.toISOString(),
    })),
  };
}

/**
 * Reconstrói um Chamado a partir do objeto lido do JSON, revivendo as datas como `Date`.
 */
function reviverChamado(bruto: ChamadoSerializado): Chamado {
  return {
    ...bruto,
    dataCriacao: new Date(bruto.dataCriacao),
    dataAtualizacao: new Date(bruto.dataAtualizacao),
    comentarios: bruto.comentarios.map((comentario) => ({
      ...comentario,
      data: new Date(comentario.data),
    })),
  };
}

/**
 * Cria um repositório de Chamados sobre um armazenamento.
 * Usa `globalThis.localStorage` quando `armazenamento` não é informado.
 */
export function criarRepositorioChamadosLocalStorage(
  armazenamento?: Armazenamento,
): RepositorioChamados {
  const armazem = armazenamento ?? globalThis.localStorage;

  /**
   * Lê e interpreta a coleção. Não altera o conteúdo gravado.
   */
  function lerColecao(): Chamado[] {
    const texto = armazem.getItem(CHAVE_CHAMADOS);
    if (texto === null || texto === undefined) {
      return [];
    }
    try {
      const bruto: unknown = JSON.parse(texto);
      if (!Array.isArray(bruto)) {
        throw new Error('formato inesperado');
      }
      // O JSON gravado por este repositório segue o formato ChamadoSerializado.
      return (bruto as ChamadoSerializado[]).map(reviverChamado);
    } catch {
      throw new Error(
        'Os dados dos chamados armazenados estão corrompidos e não puderam ser lidos.',
      );
    }
  }

  /**
   * Grava a coleção completa. A gravação é sempre a última etapa de cada operação;
   * se falhar, o conteúdo anterior permanece.
   */
  function gravarColecao(chamados: Chamado[]): void {
    const texto = JSON.stringify(chamados.map(serializarChamado));
    try {
      armazem.setItem(CHAVE_CHAMADOS, texto);
    } catch {
      throw new Error('Não foi possível gravar os chamados no armazenamento.');
    }
  }

  return {
    listarTodos() {
      return lerColecao();
    },

    buscarPorId(id) {
      return lerColecao().find((chamado) => chamado.id === id) ?? null;
    },

    salvar(dados) {
      const chamados = lerColecao();
      const idsExistentes = new Set(chamados.map((chamado) => chamado.id));
      let id = crypto.randomUUID();
      while (idsExistentes.has(id)) {
        id = crypto.randomUUID();
      }
      const novo = { ...dados, id };
      gravarColecao([...chamados, novo]);
      return novo;
    },

    atualizar(chamado) {
      const chamados = lerColecao();
      const indice = chamados.findIndex((item) => item.id === chamado.id);
      if (indice === -1) {
        throw new Error('Chamado não encontrado');
      }
      const atualizados = [...chamados];
      atualizados[indice] = chamado;
      gravarColecao(atualizados);
      return chamado;
    },
  };
}
