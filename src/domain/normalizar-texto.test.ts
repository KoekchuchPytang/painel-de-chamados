// Testes de normalizarTexto. Rodam em Node: o domínio não usa DOM.

import { describe, expect, it } from 'vitest';
import { normalizarTexto } from './normalizar-texto.js';

describe('normalizarTexto', () => {
  describe('remove acentos e converte para minúsculas', () => {
    it.each([
      ['Conexão', 'conexao'],
      ['ÚLTIMO', 'ultimo'],
      ['réde', 'rede'],
      ['ação', 'acao'],
      ['Ça va', 'ca va'],
      ['abc', 'abc'],
      ['', ''],
    ])('normaliza %j para %j', (entrada, esperado) => {
      expect(normalizarTexto(entrada)).toBe(esperado);
    });
  });

  describe('mantém o que não é acento nem letra maiúscula', () => {
    it.each([
      ['espaços nas pontas são preservados', '  a b  '],
      ['símbolos de regex são preservados', 'a.c*(['],
      ['números são preservados', 'sala 12'],
    ])('%s', (_nome, entrada) => {
      expect(normalizarTexto(entrada)).toBe(entrada);
    });
  });

  describe('valor que não é texto vira string vazia', () => {
    it.each([
      ['undefined', undefined],
      ['null', null],
      ['número', 5],
      ['objeto', {}],
      ['lista', ['a']],
    ])('%s devolve ""', (_nome, entrada) => {
      expect(normalizarTexto(entrada)).toBe('');
    });
  });

  describe('idempotência', () => {
    it.each([
      ['Conexão'],
      ['ÚLTIMO'],
      ['réde'],
      ['ação'],
      ['Ça va'],
      [''],
      ['abc'],
    ])('normalizar duas vezes %j dá o mesmo resultado', (entrada) => {
      const uma = normalizarTexto(entrada);
      expect(normalizarTexto(uma)).toBe(uma);
    });
  });

  describe('textos equivalentes ficam iguais', () => {
    it.each([
      ['Conexão', 'CONEXAO'],
      ['réde', 'REDE'],
      ['Ça va', 'ca VA'],
    ])('%j e %j normalizam para o mesmo texto', (a, b) => {
      expect(normalizarTexto(a)).toBe(normalizarTexto(b));
    });
  });
});
