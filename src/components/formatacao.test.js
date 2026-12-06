import { describe, expect, it } from 'vitest';
import { formatarDataHora, TEXTO_DATA_INDISPONIVEL } from './formatacao.js';

// Feature: interface, Property 3: Formatação de data pt-BR
// Validates: Requirements 4.4, 4.5, 12.8, 12.9
describe('formatarDataHora', () => {
  // Datas fixas em UTC, para o resultado não depender do fuso da máquina.
  it.each([
    ['meia-noite', '2024-06-15T00:00:00Z', '15/06/2024 00:00'],
    ['23:59', '2024-06-15T23:59:00Z', '15/06/2024 23:59'],
    ['31 de dezembro', '2024-12-31T14:05:00Z', '31/12/2024 14:05'],
    [
      '29 de fevereiro de ano bissexto',
      '2024-02-29T10:30:00Z',
      '29/02/2024 10:30',
    ],
    ['hora 00:05', '2025-03-10T00:05:00Z', '10/03/2025 00:05'],
    ['dia e mês com um dígito', '2025-01-02T03:04:00Z', '02/01/2025 03:04'],
  ])('formata %s como dd/mm/aaaa hh:mm (24 h)', (_descricao, iso, esperado) => {
    expect(formatarDataHora(new Date(iso), 'UTC')).toBe(esperado);
  });

  it('respeita o fuso horário recebido', () => {
    const data = new Date('2024-12-31T23:30:00Z');
    expect(formatarDataHora(data, 'UTC')).toBe('31/12/2024 23:30');
    expect(formatarDataHora(data, 'Asia/Tokyo')).toBe('01/01/2025 08:30');
  });

  it.each([
    ['Date inválida', new Date('x')],
    ['undefined', undefined],
    ['null', null],
    ['texto ISO', '2024-01-01'],
    ['número', 42],
  ])(
    'devolve "Data indisponível" para %s, sem lançar erro',
    (_descricao, entrada) => {
      expect(() => formatarDataHora(entrada, 'UTC')).not.toThrow();
      expect(formatarDataHora(entrada, 'UTC')).toBe(TEXTO_DATA_INDISPONIVEL);
    },
  );

  it('o texto de data indisponível é "Data indisponível"', () => {
    expect(TEXTO_DATA_INDISPONIVEL).toBe('Data indisponível');
  });
});
