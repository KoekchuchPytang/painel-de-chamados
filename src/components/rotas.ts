/** Tipos de rota que a aplicação conhece. */
export type Rota =
  | { tipo: 'lista' }
  | { tipo: 'novo' }
  | { tipo: 'resumo' }
  | { tipo: 'detalhe'; id: string }
  | { tipo: 'naoEncontrada' };

/** Hash da página de lista de chamados. */
export const HASH_LISTA = '#/';

/** Hash da página de novo chamado. */
export const HASH_NOVO = '#/novo';

/** Hash da página de resumo. */
export const HASH_RESUMO = '#/resumo';

// Início do hash do detalhe; o id codificado vem logo depois.
const PREFIXO_DETALHE = '#/chamado/';

// Tamanho máximo do id (depois de decodificado).
const TAMANHO_MAXIMO_ID = 128;

/** Resultado padrão para qualquer hash desconhecido. */
const ROTA_NAO_ENCONTRADA: Rota = { tipo: 'naoEncontrada' };

/**
 * Interpreta o hash da URL. Função pura e total: nunca lança erro.
 *  - '', '#', '#/'           -> lista
 *  - '#/novo'                -> novo
 *  - '#/resumo'              -> resumo
 *  - '#/chamado/<id>'        -> detalhe, se o id decodificado tem de 1 a 128
 *                               caracteres e não contém '/'
 *  - qualquer outro valor    -> naoEncontrada (inclui '%' malformado e
 *                               entradas que não são texto)
 *
 */
export function interpretarHash(hash: unknown): Rota {
  // Entrada que não é texto (undefined, null, número...) não é rota válida.
  if (typeof hash !== 'string') {
    return { ...ROTA_NAO_ENCONTRADA };
  }

  if (hash === '' || hash === '#' || hash === HASH_LISTA) {
    return { tipo: 'lista' };
  }

  if (hash === HASH_NOVO) {
    return { tipo: 'novo' };
  }

  if (hash === HASH_RESUMO) {
    return { tipo: 'resumo' };
  }

  if (hash.startsWith(PREFIXO_DETALHE)) {
    const idCodificado = hash.slice(PREFIXO_DETALHE.length);

    // decodeURIComponent lança erro quando há '%' malformado.
    let id: string;
    try {
      id = decodeURIComponent(idCodificado);
    } catch {
      return { ...ROTA_NAO_ENCONTRADA };
    }

    const tamanhoValido = id.length >= 1 && id.length <= TAMANHO_MAXIMO_ID;
    if (tamanhoValido && !id.includes('/')) {
      return { tipo: 'detalhe', id };
    }
  }

  return { ...ROTA_NAO_ENCONTRADA };
}

/**
 * Monta o hash do detalhe, com o id codificado por encodeURIComponent.
 *
 * Ex.: "#/chamado/a%3Fb"
 */
export function montarHashDetalhe(id: string): string {
  return PREFIXO_DETALHE + encodeURIComponent(id);
}
