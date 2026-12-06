// Normalização de texto para comparações (usada na busca).
// Função pura: sem DOM e sem localStorage.

/**
 * Normaliza um texto para comparação sem diferenciar caixa nem acentos.
 *  - Decompõe em NFD: "ã" vira "a" + marca de til.
 *  - Remove as marcas de acento (categoria Unicode \p{M}).
 *  - Converte para minúsculas.
 *  - Valor que não é texto (undefined, null, número...) vira ''.
 *  - É idempotente: normalizar um texto já normalizado não muda nada.
 *
 * @param {unknown} texto texto original
 * @returns {string} texto normalizado
 */
export function normalizarTexto(texto) {
  if (typeof texto !== 'string') {
    return '';
  }
  return texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}
