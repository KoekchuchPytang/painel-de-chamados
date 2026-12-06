// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { criarElemento } from './elemento.js';

// Cargas fixas que seriam perigosas se interpretadas como HTML.
const CARGAS = [
  ['tag b', '<b>x</b>'],
  ['tag script', '<script>alert(1)</script>'],
  ['img com onerror', '<img src=x onerror=alert(1)>'],
  ['entidade HTML', '&lt;i&gt;'],
  ['quebra de linha', 'linha 1\nlinha 2\n<b>linha 3</b>'],
];

describe('criarElemento', () => {
  // Feature: interface, Property 5: Texto de usuário é sempre literal
  describe('texto de usuário', () => {
    it.each(CARGAS)(
      'atributo texto grava a carga literal (%s)',
      (_nome, carga) => {
        const elemento = criarElemento('p', { texto: carga });

        expect(elemento.textContent).toBe(carga);
        expect(elemento.children).toHaveLength(0);
      },
    );

    it.each(CARGAS)(
      'filho em texto vira nó de texto literal (%s)',
      (_nome, carga) => {
        const elemento = criarElemento('p', {}, [carga]);

        expect(elemento.textContent).toBe(carga);
        expect(elemento.children).toHaveLength(0);
        expect(elemento.firstChild.nodeType).toBe(Node.TEXT_NODE);
      },
    );
  });

  describe('atributos', () => {
    it('cria o elemento com a tag pedida', () => {
      expect(criarElemento('section').tagName).toBe('SECTION');
    });

    it('"classe" vira className', () => {
      const elemento = criarElemento('div', { classe: 'card destaque' });

      expect(elemento.className).toBe('card destaque');
    });

    it('atributo comum é gravado como texto', () => {
      const elemento = criarElemento('a', { href: '#/novo', tabindex: 0 });

      expect(elemento.getAttribute('href')).toBe('#/novo');
      expect(elemento.getAttribute('tabindex')).toBe('0');
    });

    it('true cria o atributo vazio', () => {
      const elemento = criarElemento('button', { disabled: true });

      expect(elemento.hasAttribute('disabled')).toBe(true);
      expect(elemento.getAttribute('disabled')).toBe('');
    });

    it.each([
      ['false', false],
      ['null', null],
      ['undefined', undefined],
    ])('%s não cria o atributo', (_nome, valor) => {
      const elemento = criarElemento('button', { disabled: valor });

      expect(elemento.hasAttribute('disabled')).toBe(false);
    });

    it.each([
      ['onclick', 'alert(1)'],
      ['onerror', 'alert(1)'],
      ['onload', 'alert(1)'],
      ['ONCLICK', 'alert(1)'],
    ])('atributo %s lança Error', (nome, valor) => {
      expect(() => criarElemento('div', { [nome]: valor })).toThrow(Error);
    });

    it('atributo on* lança Error mesmo com valor vazio', () => {
      expect(() => criarElemento('div', { onclick: null })).toThrow(Error);
    });
  });

  describe('filhos', () => {
    it('aceita nós DOM já criados, na ordem recebida', () => {
      const primeiro = criarElemento('span', { texto: 'a' });
      const segundo = criarElemento('span', { texto: 'b' });

      const elemento = criarElemento('div', {}, [primeiro, segundo]);

      expect(Array.from(elemento.children)).toEqual([primeiro, segundo]);
    });

    it('mistura texto e nós DOM', () => {
      const negrito = criarElemento('strong', { texto: 'b' });

      const elemento = criarElemento('p', {}, ['a', negrito, 'c']);

      expect(elemento.textContent).toBe('abc');
      expect(elemento.children).toHaveLength(1);
    });

    it.each([
      ['null', null],
      ['undefined', undefined],
      ['false', false],
    ])('filho %s é ignorado', (_nome, valor) => {
      const elemento = criarElemento('p', {}, [valor, 'x']);

      expect(elemento.childNodes).toHaveLength(1);
      expect(elemento.textContent).toBe('x');
    });

    it('sem atributos nem filhos devolve elemento vazio', () => {
      const elemento = criarElemento('div');

      expect(elemento.attributes).toHaveLength(0);
      expect(elemento.childNodes).toHaveLength(0);
    });
  });
});
