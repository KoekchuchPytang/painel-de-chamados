// Preferência de tema (claro/escuro). Fica em src/session porque é uma
// preferência simples de interface, do mesmo tipo do usuário atual:
// pequena, por navegador e sem relação com os dados dos chamados.
// Aqui ficam a leitura/gravação no localStorage e o atributo data-tema no <html>.
// A decisão de qual tema vale é uma função pura em src/domain/tema.ts.
import { alternarTema, ehTema, resolverTema } from '../domain/tema';
import type { Tema } from '../domain/tema';

/** Chave própria da preferência. Guarda só "claro" ou "escuro". */
export const CHAVE_TEMA = 'painel-de-chamados:tema';

/** Consulta de mídia que o navegador usa para a preferência de tema do sistema. */
const CONSULTA_SISTEMA_ESCURO = '(prefers-color-scheme: dark)';

/** Operações da preferência de tema. */
export type PreferenciaTema = {
  /** Tema que está valendo agora (a escolha da pessoa ou, sem escolha, o do sistema). */
  obterTema: () => Tema;
  /** Escolhe o tema oposto ao atual, grava a escolha e aplica no documento. */
  alternar: () => void;
  /** Registra um ouvinte chamado a cada troca. Devolve a função que cancela. */
  aoMudar: (ouvinte: () => void) => () => void;
};

/** Pergunta ao navegador se o sistema prefere o tema escuro. */
function sistemaPrefereEscuroNoNavegador(): boolean {
  // Alguns ambientes (como o jsdom dos testes) não têm matchMedia.
  if (typeof globalThis.matchMedia !== 'function') {
    return false;
  }
  return globalThis.matchMedia(CONSULTA_SISTEMA_ESCURO).matches;
}

/**
 * Cria a preferência de tema.
 * - Lê a escolha guardada; valor ausente, inválido ou erro de leitura = sem escolha.
 * - Com escolha, aplica data-tema no `elemento` (o <html>). Sem escolha, não
 *   aplica nada: o CSS segue sozinho a preferência do sistema.
 */
export function criarPreferenciaTema(
  armazenamento: Pick<Storage, 'getItem' | 'setItem'> = globalThis.localStorage,
  elemento: Pick<Element, 'setAttribute'> = document.documentElement,
  sistemaPrefereEscuro: () => boolean = sistemaPrefereEscuroNoNavegador,
): PreferenciaTema {
  let escolha: Tema | null = null;
  try {
    const valorGuardado = armazenamento.getItem(CHAVE_TEMA);
    escolha = ehTema(valorGuardado) ? valorGuardado : null;
  } catch {
    escolha = null;
  }
  if (escolha !== null) {
    elemento.setAttribute('data-tema', escolha);
  }

  const ouvintes: Array<() => void> = [];

  function obterTema(): Tema {
    return resolverTema(escolha, sistemaPrefereEscuro());
  }

  function alternar(): void {
    escolha = alternarTema(obterTema());
    elemento.setAttribute('data-tema', escolha);
    // Falha ao gravar não impede o uso: a escolha continua valendo em memória.
    try {
      armazenamento.setItem(CHAVE_TEMA, escolha);
    } catch {
      // Ignorado de propósito.
    }
    for (const ouvinte of [...ouvintes]) {
      ouvinte();
    }
  }

  function aoMudar(ouvinte: () => void): () => void {
    ouvintes.push(ouvinte);
    return () => {
      const posicao = ouvintes.indexOf(ouvinte);
      if (posicao !== -1) {
        ouvintes.splice(posicao, 1);
      }
    };
  }

  return { obterTema, alternar, aoMudar };
}
