import { describe, expect, it } from 'vitest';
import { interpretarHash, montarHashDetalhe } from './rotas.js';

const NAO_ENCONTRADA = { tipo: 'naoEncontrada' };

// Feature: interface, Property 1: Interpretação do hash é total e correta
// Validates: Requirements 1.1, 1.2, 1.3, 1.5, 15.6
describe('interpretarHash', () => {
  it.each([
    ['vazio', ''],
    ['só o #', '#'],
    ['#/', '#/'],
  ])('interpreta %s como lista', (_descricao, hash) => {
    expect(interpretarHash(hash)).toEqual({ tipo: 'lista' });
  });

  it('interpreta #/novo como novo', () => {
    expect(interpretarHash('#/novo')).toEqual({ tipo: 'novo' });
  });

  it.each([
    ['id simples', '#/chamado/abc', 'abc'],
    ['id codificado', '#/chamado/a%20b', 'a b'],
    ['id com 1 caractere', '#/chamado/x', 'x'],
    ['id com 128 caracteres', `#/chamado/${'a'.repeat(128)}`, 'a'.repeat(128)],
  ])('interpreta %s como detalhe', (_descricao, hash, idEsperado) => {
    expect(interpretarHash(hash)).toEqual({ tipo: 'detalhe', id: idEsperado });
  });

  it.each([
    ['id vazio', '#/chamado/'],
    ['id com barra', '#/chamado/a/b'],
    ['id com barra codificada', '#/chamado/a%2Fb'],
    ['sufixo depois de novo', '#/novo/x'],
    ['rota desconhecida', '#/outra'],
    ['escape % malformado', '#/chamado/%E0%A4%A'],
    ['id com 129 caracteres', `#/chamado/${'a'.repeat(129)}`],
    ['undefined', undefined],
    ['null', null],
    ['número', 42],
  ])('interpreta %s como naoEncontrada, sem lançar erro', (_d, hash) => {
    expect(interpretarHash(hash)).toEqual(NAO_ENCONTRADA);
  });
});

// Feature: interface, Property 2: Ida e volta do id no hash
// Validates: Requirements 1.3, 15.4, 15.5
describe('montarHashDetalhe + interpretarHash (ida e volta do id)', () => {
  it.each([
    ['UUID', '3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b'],
    ['espaço', 'a b'],
    ['interrogação', 'a?b'],
    ['cerquilha', 'a#b'],
    ['porcentagem', '100%'],
    ['acento', 'ação'],
    ['e comercial e igual', 'x&y=z'],
  ])(
    'devolve o mesmo id depois de montar e interpretar (%s)',
    (_descricao, id) => {
      expect(interpretarHash(montarHashDetalhe(id))).toEqual({
        tipo: 'detalhe',
        id,
      });
    },
  );
});
