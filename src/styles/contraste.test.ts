// Confere os pares de cor dos tokens nos dois temas (mínimo WCAG AA: 4,5:1).
// Lê o tokens.css de verdade, então uma cor alterada sem cuidado reprova o teste.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8');

/** Pega as variáveis (--nome: #valor) do bloco que começa com o seletor informado. */
function lerVariaveis(seletor: string): Record<string, string> {
  const inicio = css.indexOf(seletor);
  const fim = css.indexOf('}', inicio);
  const bloco = css.slice(inicio, fim);
  const variaveis: Record<string, string> = {};
  for (const [, nome, valor] of bloco.matchAll(
    /(--[\w-]+):\s*(#[0-9a-f]{6})/gi,
  )) {
    variaveis[nome] = valor;
  }
  return variaveis;
}

/** Luminância relativa de uma cor #rrggbb (fórmula da WCAG). */
function luminancia(cor: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((posicao) => parseInt(cor.slice(posicao, posicao + 2), 16) / 255)
    .map((canal) =>
      canal <= 0.03928 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4,
    );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Razão de contraste entre duas cores (de 1 a 21). */
function contraste(corA: string, corB: string): number {
  const [maior, menor] = [luminancia(corA), luminancia(corB)].sort(
    (a, b) => b - a,
  );
  return (maior + 0.05) / (menor + 0.05);
}

const claro = lerVariaveis(':root {');
const escuro = lerVariaveis(":root[data-tema='escuro'] {");
// No tema escuro, o que não foi redefinido continua valendo do :root.
const escuroCompleto = { ...claro, ...escuro };

const PARES_BADGE = [
  'badge-aberto',
  'badge-em-andamento',
  'badge-resolvido',
  'badge-fechado',
  'badge-baixa',
  'badge-media',
  'badge-alta',
  'badge-critica',
].map((nome) => [nome.replace('badge-', '')]);

describe('contraste dos tokens', () => {
  it.each(PARES_BADGE)('badge %s tem 4,5:1 ou mais nos dois temas', (nome) => {
    for (const tema of [claro, escuroCompleto]) {
      const texto = tema[`--badge-${nome}-texto`];
      const fundo = tema[`--badge-${nome}-fundo`];
      expect(contraste(texto, fundo)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each([
    ['texto', '--cor-texto', '--cor-fundo'],
    ['texto na superfície', '--cor-texto', '--cor-superficie'],
    ['texto secundário', '--cor-texto-secundario', '--cor-superficie'],
    ['link', '--cor-primaria', '--cor-superficie'],
    ['botão primário', '--cor-primaria-texto', '--cor-primaria'],
    ['erro', '--cor-erro', '--cor-superficie'],
    ['cabeçalho', '--cor-cabecalho-texto', '--cor-cabecalho'],
    ['aviso de parado', '--aviso-parado-texto', '--aviso-parado-fundo'],
  ])('%s tem 4,5:1 ou mais nos dois temas', (_nome, textoVar, fundoVar) => {
    for (const tema of [claro, escuroCompleto]) {
      expect(contraste(tema[textoVar], tema[fundoVar])).toBeGreaterThanOrEqual(
        4.5,
      );
    }
  });

  it('o bloco da @media é igual ao do data-tema="escuro"', () => {
    const daMedia = lerVariaveis(":root:not([data-tema='claro']) {");
    expect(daMedia).toEqual(escuro);
  });
});
