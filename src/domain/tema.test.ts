import { describe, expect, it } from 'vitest';
import { alternarTema, ehTema, resolverTema, Tema } from './tema';

describe('ehTema', () => {
  it.each([
    ['claro', true],
    ['escuro', true],
    ['azul', false],
    ['', false],
    [null, false],
    [undefined, false],
  ])('ehTema(%j) = %s', (valor, esperado) => {
    expect(ehTema(valor)).toBe(esperado);
  });
});

describe('resolverTema', () => {
  it.each([
    [Tema.CLARO, true, Tema.CLARO], // a escolha clara vence o sistema escuro
    [Tema.ESCURO, false, Tema.ESCURO], // a escolha escura vence o sistema claro
    [null, true, Tema.ESCURO], // sem escolha, segue o sistema escuro
    [null, false, Tema.CLARO], // sem escolha, segue o sistema claro
  ])(
    'escolha %j com sistema escuro=%s resulta em %s',
    (escolha, sistemaEscuro, esperado) => {
      expect(resolverTema(escolha, sistemaEscuro)).toBe(esperado);
    },
  );
});

describe('alternarTema', () => {
  it.each([
    [Tema.CLARO, Tema.ESCURO],
    [Tema.ESCURO, Tema.CLARO],
  ])('de %s vai para %s', (atual, esperado) => {
    expect(alternarTema(atual)).toBe(esperado);
  });
});
