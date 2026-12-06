// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { criarChamadoDeTeste } from '../testes/auxiliares.js';
import { criarCardChamado } from './card-chamado.js';
import { montarHashDetalhe } from './rotas.js';

// Busca o elemento de um campo do card pelo atributo data-campo.
function campo(card, nome) {
  return card.querySelector(`[data-campo="${nome}"]`);
}

// Ids fixos, incluindo caracteres especiais que precisam ser codificados.
const IDS = [
  ['UUID', '3f2b8c1e-5d4a-4b7e-9c10-0a1b2c3d4e5f'],
  ['espaço', 'a b'],
  ['interrogação', 'a?b'],
  ['cerquilha', 'a#b'],
  ['porcentagem', '100%'],
  ['acento', 'ação'],
  ['e comercial', 'x&y=z'],
];

// Cargas que seriam perigosas se interpretadas como HTML.
const CARGAS = [
  ['tag b', '<b>x</b>'],
  ['tag script', '<script>alert(1)</script>'],
  ['img com onerror', '<img src=x onerror=alert(1)>'],
  ['tag i', '<i>x</i>'],
];

describe('criarCardChamado: estrutura', () => {
  it('é um <article class="card">', () => {
    const card = criarCardChamado(criarChamadoDeTeste());

    expect(card.tagName).toBe('ARTICLE');
    expect(card.classList.contains('card')).toBe(true);
  });

  it('mostra cada campo em um elemento próprio', () => {
    const chamado = criarChamadoDeTeste({
      categoria: 'Rede',
      solicitante: 'Bia',
      responsavel: 'Carlos',
    });
    const card = criarCardChamado(chamado);

    expect(campo(card, 'status').textContent).toBe(chamado.status);
    expect(campo(card, 'prioridade').textContent).toBe(chamado.prioridade);
    expect(campo(card, 'categoria').textContent).toBe('Rede');
    expect(campo(card, 'solicitante').textContent).toBe('Bia');
    expect(campo(card, 'responsavel').textContent).toBe('Carlos');
    expect(campo(card, 'dataCriacao').textContent).toMatch(
      /^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/,
    );
  });

  it('status e prioridade são badges', () => {
    const card = criarCardChamado(criarChamadoDeTeste());

    expect(campo(card, 'status').querySelector('.badge')).not.toBeNull();
    expect(campo(card, 'prioridade').querySelector('.badge')).not.toBeNull();
  });

  it('mostra "Sem responsável" quando o responsável é null', () => {
    const card = criarCardChamado(criarChamadoDeTeste({ responsavel: null }));

    expect(campo(card, 'responsavel').textContent).toBe('Sem responsável');
  });

  it('mostra o responsável quando preenchido', () => {
    const card = criarCardChamado(
      criarChamadoDeTeste({ responsavel: 'Carlos' }),
    );

    expect(campo(card, 'responsavel').textContent).toBe('Carlos');
    expect(card.textContent).not.toContain('Sem responsável');
  });

  it('tem exatamente um link, dentro do <h3>, com o título', () => {
    const card = criarCardChamado(
      criarChamadoDeTeste({ titulo: 'Meu título' }),
    );
    const links = card.querySelectorAll('a');

    expect(links).toHaveLength(1);
    expect(links[0].parentElement.tagName).toBe('H3');
    expect(links[0].textContent).toBe('Meu título');
  });
});

describe('criarCardChamado: data de criação', () => {
  it.each([
    ['Date inválida', new Date('xyz')],
    ['null', null],
    ['texto', '2025-03-10'],
  ])(
    'data inválida (%s) mostra "Data indisponível" e mantém os demais campos',
    (_nome, dataInvalida) => {
      const chamado = criarChamadoDeTeste({
        dataCriacao: dataInvalida,
        categoria: 'Rede',
        solicitante: 'Bia',
        responsavel: 'Carlos',
      });
      const card = criarCardChamado(chamado);

      expect(campo(card, 'dataCriacao').textContent).toBe('Data indisponível');
      expect(card.querySelector('a').textContent).toBe(chamado.titulo);
      expect(campo(card, 'status').textContent).toBe(chamado.status);
      expect(campo(card, 'prioridade').textContent).toBe(chamado.prioridade);
      expect(campo(card, 'categoria').textContent).toBe('Rede');
      expect(campo(card, 'solicitante').textContent).toBe('Bia');
      expect(campo(card, 'responsavel').textContent).toBe('Carlos');
    },
  );

  // Feature: interface, Property 3 (parte do card): formato com getters locais
  it.each([
    ['meio do ano', new Date(2025, 5, 15, 14, 30)],
    ['meia-noite', new Date(2025, 0, 1, 0, 0)],
    ['fim do dia', new Date(2024, 11, 31, 23, 59)],
    ['dia e mês de um dígito', new Date(2025, 2, 5, 9, 7)],
  ])('formata a data de criação (%s) no fuso local', (_nome, data) => {
    const card = criarCardChamado(criarChamadoDeTeste({ dataCriacao: data }));
    const dois = (n) => String(n).padStart(2, '0');
    const esperado = `${dois(data.getDate())}/${dois(data.getMonth() + 1)}/${data.getFullYear()} ${dois(data.getHours())}:${dois(data.getMinutes())}`;

    expect(campo(card, 'dataCriacao').textContent).toBe(esperado);
  });
});

// Feature: interface, Property 2 (parte do card): ida e volta do id no hash
// Validates: Requirements 4.1, 15.4
describe('criarCardChamado: href do link', () => {
  it.each(IDS)('o href do link usa montarHashDetalhe (%s)', (_nome, id) => {
    const card = criarCardChamado(criarChamadoDeTeste({ id }));

    expect(card.querySelector('a').getAttribute('href')).toBe(
      montarHashDetalhe(id),
    );
  });
});

// Feature: interface, Property 5 (parte do card): texto de usuário é literal
// Validates: Requirements 4.7, 15.3
describe('criarCardChamado: texto de usuário literal', () => {
  const PROIBIDOS = 'b, script, img, i';

  it.each(CARGAS)('título com carga (%s) vira texto', (_nome, carga) => {
    const card = criarCardChamado(criarChamadoDeTeste({ titulo: carga }));

    expect(card.querySelector('a').textContent).toBe(carga);
    expect(card.querySelector(PROIBIDOS)).toBeNull();
  });

  it.each(CARGAS)('solicitante com carga (%s) vira texto', (_nome, carga) => {
    const card = criarCardChamado(criarChamadoDeTeste({ solicitante: carga }));

    expect(campo(card, 'solicitante').textContent).toBe(carga);
    expect(card.querySelector(PROIBIDOS)).toBeNull();
  });

  it.each(CARGAS)('responsável com carga (%s) vira texto', (_nome, carga) => {
    const card = criarCardChamado(criarChamadoDeTeste({ responsavel: carga }));

    expect(campo(card, 'responsavel').textContent).toBe(carga);
    expect(card.querySelector(PROIBIDOS)).toBeNull();
  });
});
