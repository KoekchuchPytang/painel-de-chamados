import { describe, expect, it } from 'vitest';
import { Acao, Perfil } from './constantes';
import { permiteAcao } from './permissoes';

describe('permiteAcao', () => {
  describe('tabela de perfis e ações', () => {
    it.each([
      [Perfil.ATENDENTE, Acao.ASSUMIR, true],
      [Perfil.ATENDENTE, Acao.MUDAR_STATUS, true],
      [Perfil.ATENDENTE, Acao.FECHAR, true],
      [Perfil.SOLICITANTE, Acao.ASSUMIR, false],
      [Perfil.SOLICITANTE, Acao.MUDAR_STATUS, false],
      [Perfil.SOLICITANTE, Acao.FECHAR, false],
    ])('perfil %s e ação %s resulta em %s', (perfil, acao, esperado) => {
      expect(permiteAcao(perfil, acao)).toBe(esperado);
    });
  });

  describe('perfis inválidos', () => {
    it.each([
      ['ausente', undefined],
      ['undefined', undefined],
      ['null', null],
      ['vazio', ''],
      ['caixa minúscula', 'atendente'],
      ['caixa maiúscula', 'ATENDENTE'],
    ])('perfil %s devolve false sem lançar erro', (_descricao, perfil) => {
      for (const acao of Object.values(Acao)) {
        expect(() =>
          permiteAcao(perfil as unknown as Perfil, acao),
        ).not.toThrow();
        expect(permiteAcao(perfil as unknown as Perfil, acao)).toBe(false);
      }
    });

    it('chamada sem argumentos devolve false', () => {
      expect((permiteAcao as unknown as () => boolean)()).toBe(false);
    });
  });

  describe('ações inválidas', () => {
    it.each([
      ['desconhecida', 'excluir'],
      ['ausente', undefined],
      ['null', null],
      ['vazia', ''],
      ['com caixa diferente', 'ASSUMIR'],
    ])(
      'ação %s devolve false para o Atendente sem lançar erro',
      (_descricao, acao) => {
        expect(() =>
          permiteAcao(Perfil.ATENDENTE, acao as unknown as Acao),
        ).not.toThrow();
        expect(permiteAcao(Perfil.ATENDENTE, acao as unknown as Acao)).toBe(
          false,
        );
      },
    );

    it('perfil Atendente sem ação devolve false', () => {
      expect(
        (permiteAcao as unknown as (perfil: Perfil) => boolean)(
          Perfil.ATENDENTE,
        ),
      ).toBe(false);
    });
  });
});

describe('Property 12 (permissões)', () => {
  const perfis = [
    Perfil.ATENDENTE,
    Perfil.SOLICITANTE,
    undefined,
    null,
    '',
    ' ',
    'atendente',
    'ATENDENTE',
    'aTENDENTE',
    'solicitante',
    'SOLICITANTE',
    'Solicitante ',
    ' Atendente',
    'Admin',
    0,
    {},
  ];
  const acoes = [
    ...Object.values(Acao),
    'excluir',
    'assumir',
    'ASSUMIR',
    '',
    undefined,
    null,
  ];

  // Feature: dominio-e-dados, Property 12: Somente o Atendente tem permissão para qualquer uma das três ações
  // Validates: Requirements 9.4, 9.6, 9.7, 9.9
  it.each(perfis.flatMap((perfil) => acoes.map((acao) => [perfil, acao])))(
    'permiteAcao(%j, %j) só é true para Atendente com ação válida',
    (perfil, acao) => {
      const esperado =
        perfil === Perfil.ATENDENTE &&
        (Object.values(Acao) as unknown[]).includes(acao);
      const perfilTipado = perfil as unknown as Perfil;
      const acaoTipada = acao as unknown as Acao;
      expect(() => permiteAcao(perfilTipado, acaoTipada)).not.toThrow();
      expect(permiteAcao(perfilTipado, acaoTipada)).toBe(esperado);
    },
  );
});
