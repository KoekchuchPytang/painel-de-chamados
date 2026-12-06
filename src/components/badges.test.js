// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { PRIORIDADES, Status } from '../domain/constantes.js';
import { criarBadgePrioridade, criarBadgeStatus } from './badges.js';

// Feature: interface, Property 4: Badges exibem o valor exato e têm classe distinta
// Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6

const VALORES_STATUS = Object.values(Status);
const VALORES_PRIORIDADE = [...PRIORIDADES];

// Monta, de forma determinística, todos os pares ordenados [a, b] com a !== b.
function paresDistintos(valores) {
  return valores.flatMap((a) =>
    valores.filter((b) => b !== a).map((b) => [a, b]),
  );
}

const PARES_STATUS = paresDistintos(VALORES_STATUS);
const PARES_PRIORIDADE = paresDistintos(VALORES_PRIORIDADE);

// Lista fixa de valores inválidos: [descrição, valor, texto esperado].
const INVALIDOS = [
  ['undefined', undefined, ''],
  ['null', null, ''],
  ['string vazia', '', ''],
  ['texto desconhecido', 'xyz', 'xyz'],
  ['número', 5, '5'],
];

// Devolve as classes do badge que não são a classe base "badge".
function classesDeCor(badge) {
  return [...badge.classList].filter((classe) => classe !== 'badge');
}

describe('criarBadgeStatus', () => {
  it.each(VALORES_STATUS)('exibe exatamente o texto "%s"', (status) => {
    const badge = criarBadgeStatus(status);

    expect(badge.tagName).toBe('SPAN');
    expect(badge.classList.contains('badge')).toBe(true);
    expect(badge.textContent).toBe(status);
  });

  it.each(VALORES_STATUS)(
    '"%s" tem uma única classe de cor de status',
    (status) => {
      const cores = classesDeCor(criarBadgeStatus(status));
      expect(cores).toHaveLength(1);
      expect(cores[0]).toMatch(/^badge-status-/);
    },
  );

  // Cada par ordenado de status distintos não pode compartilhar a classe de cor.
  it.each(PARES_STATUS)(
    '"%s" e "%s" têm classes de cor diferentes',
    (status, outro) => {
      expect(classesDeCor(criarBadgeStatus(status))).not.toContain(
        classesDeCor(criarBadgeStatus(outro))[0],
      );
    },
  );

  it('usa 4 classes de cor diferentes para os 4 status', () => {
    const todas = VALORES_STATUS.map(
      (s) => classesDeCor(criarBadgeStatus(s))[0],
    );
    expect(new Set(todas).size).toBe(4);
  });

  it.each(INVALIDOS)(
    'valor inválido (%s) não lança e fica sem cor',
    (_nome, valor, texto) => {
      const badge = criarBadgeStatus(valor);

      expect(classesDeCor(badge)).toEqual([]);
      expect(badge.classList.contains('badge')).toBe(true);
      expect(badge.textContent).toBe(texto);
    },
  );
});

describe('criarBadgePrioridade', () => {
  it.each(VALORES_PRIORIDADE)('exibe exatamente o texto "%s"', (prioridade) => {
    const badge = criarBadgePrioridade(prioridade);

    expect(badge.tagName).toBe('SPAN');
    expect(badge.classList.contains('badge')).toBe(true);
    expect(badge.textContent).toBe(prioridade);
  });

  it.each(VALORES_PRIORIDADE)(
    '"%s" tem uma única classe de cor de prioridade',
    (prioridade) => {
      const cores = classesDeCor(criarBadgePrioridade(prioridade));
      expect(cores).toHaveLength(1);
      expect(cores[0]).toMatch(/^badge-prioridade-/);
    },
  );

  // Cada par ordenado de prioridades distintas não pode compartilhar a classe.
  it.each(PARES_PRIORIDADE)(
    '"%s" e "%s" têm classes de cor diferentes',
    (prioridade, outra) => {
      expect(classesDeCor(criarBadgePrioridade(prioridade))).not.toContain(
        classesDeCor(criarBadgePrioridade(outra))[0],
      );
    },
  );

  it('usa 4 classes de cor diferentes para as 4 prioridades', () => {
    const todas = VALORES_PRIORIDADE.map(
      (p) => classesDeCor(criarBadgePrioridade(p))[0],
    );
    expect(new Set(todas).size).toBe(4);
  });

  it.each(INVALIDOS)(
    'valor inválido (%s) não lança e fica sem cor',
    (_nome, valor, texto) => {
      const badge = criarBadgePrioridade(valor);

      expect(classesDeCor(badge)).toEqual([]);
      expect(badge.classList.contains('badge')).toBe(true);
      expect(badge.textContent).toBe(texto);
    },
  );
});
