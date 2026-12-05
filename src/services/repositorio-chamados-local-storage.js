// Implementação do repositório de Chamados sobre o localStorage.
// O contrato está documentado em repositorio-chamados.js.
// A coleção completa fica em JSON sob uma única chave; datas são gravadas em ISO 8601.

/** @typedef {import('../domain/modelo-chamado.js').Chamado} Chamado */
/** @typedef {import('./repositorio-chamados.js').RepositorioChamados} RepositorioChamados */

/**
 * Interface mínima de armazenamento (compatível com `localStorage`).
 * @typedef {Object} Armazenamento
 * @property {(chave: string) => string|null} getItem
 * @property {(chave: string, valor: string) => void} setItem
 * @property {(chave: string) => void} removeItem
 */

export const CHAVE_CHAMADOS = 'painel-de-chamados:chamados';

/**
 * Converte um Chamado em objeto serializável (datas em ISO 8601).
 * @param {Chamado} chamado
 * @returns {object}
 */
function serializarChamado(chamado) {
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
 * @param {any} bruto
 * @returns {Chamado}
 */
function reviverChamado(bruto) {
  return {
    ...bruto,
    dataCriacao: new Date(bruto.dataCriacao),
    dataAtualizacao: new Date(bruto.dataAtualizacao),
    comentarios: bruto.comentarios.map((/** @type {any} */ comentario) => ({
      ...comentario,
      data: new Date(comentario.data),
    })),
  };
}

/**
 * Cria um repositório de Chamados sobre um armazenamento.
 * @param {Armazenamento} [armazenamento] usa `globalThis.localStorage` quando não informado
 * @returns {RepositorioChamados}
 */
export function criarRepositorioChamadosLocalStorage(armazenamento) {
  const armazem = armazenamento ?? globalThis.localStorage;

  /**
   * Lê e interpreta a coleção. Não altera o conteúdo gravado.
   * @returns {Chamado[]}
   */
  function lerColecao() {
    const texto = armazem.getItem(CHAVE_CHAMADOS);
    if (texto === null || texto === undefined) {
      return [];
    }
    try {
      const bruto = JSON.parse(texto);
      if (!Array.isArray(bruto)) {
        throw new Error('formato inesperado');
      }
      return bruto.map(reviverChamado);
    } catch {
      throw new Error(
        'Os dados dos chamados armazenados estão corrompidos e não puderam ser lidos.',
      );
    }
  }

  /**
   * Grava a coleção completa. A gravação é sempre a última etapa de cada operação;
   * se falhar, o conteúdo anterior permanece.
   * @param {Chamado[]} chamados
   */
  function gravarColecao(chamados) {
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
