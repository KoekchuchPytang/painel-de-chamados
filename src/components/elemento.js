/**
 * Cria um elemento DOM sem nunca interpretar texto como HTML.
 * - `atributos`: mapa nome -> valor. `classe` vira `className`; `texto` vira `textContent`.
 *   Valores `null`, `undefined` e `false` são ignorados; `true` cria o atributo vazio.
 *   Nomes que começam com "on" lançam Error (manipuladores de evento só por addEventListener).
 * - `filhos`: lista de textos (viram nós de texto) ou de nós DOM já criados.
 *
 * @param {string} tag
 * @param {Record<string, string|number|boolean|null|undefined>} [atributos]
 * @param {Array<string|Node>} [filhos]
 * @returns {HTMLElement}
 */
export function criarElemento(tag, atributos = {}, filhos = []) {
  const elemento = document.createElement(tag);

  for (const [nome, valor] of Object.entries(atributos)) {
    // Atributos como onclick ou onerror executariam código: são proibidos.
    // Para reagir a eventos, use addEventListener no componente.
    if (nome.toLowerCase().startsWith('on')) {
      throw new Error(
        `Atributo "${nome}" não é permitido: use addEventListener para eventos.`,
      );
    }

    // Valores vazios não geram atributo nenhum.
    if (valor === null || valor === undefined || valor === false) {
      continue;
    }

    if (nome === 'classe') {
      elemento.className = String(valor);
    } else if (nome === 'texto') {
      // textContent grava o texto literalmente, sem interpretar HTML.
      elemento.textContent = String(valor);
    } else if (valor === true) {
      // Atributo booleano (ex.: disabled): existe, com valor vazio.
      elemento.setAttribute(nome, '');
    } else {
      elemento.setAttribute(nome, String(valor));
    }
  }

  for (const filho of filhos) {
    if (filho === null || filho === undefined || filho === false) {
      continue;
    }

    if (typeof filho === 'string') {
      // Texto vira nó de texto: nunca é lido como HTML.
      elemento.appendChild(document.createTextNode(filho));
    } else {
      // Nó DOM já criado (outro elemento).
      elemento.appendChild(filho);
    }
  }

  return elemento;
}
