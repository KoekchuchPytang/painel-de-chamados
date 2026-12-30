// Regras do tema visual (claro ou escuro). Funções puras: não tocam no DOM
// nem no localStorage. Quem lê e grava a escolha é a camada src/session.

/** Os dois temas possíveis. Os textos são os mesmos usados no atributo data-tema. */
export const Tema = {
  CLARO: 'claro',
  ESCURO: 'escuro',
} as const;

export type Tema = (typeof Tema)[keyof typeof Tema];

/** Indica se um valor qualquer (por exemplo, lido do localStorage) é um tema válido. */
export function ehTema(valor: unknown): valor is Tema {
  return valor === Tema.CLARO || valor === Tema.ESCURO;
}

/**
 * Decide qual tema vale agora.
 * Se a pessoa já escolheu um tema, a escolha vence; sem escolha (null),
 * vale a preferência do sistema.
 */
export function resolverTema(
  escolha: Tema | null,
  sistemaPrefereEscuro: boolean,
): Tema {
  if (escolha !== null) {
    return escolha;
  }
  return sistemaPrefereEscuro ? Tema.ESCURO : Tema.CLARO;
}

/** Devolve o tema oposto ao informado. */
export function alternarTema(tema: Tema): Tema {
  return tema === Tema.CLARO ? Tema.ESCURO : Tema.CLARO;
}
