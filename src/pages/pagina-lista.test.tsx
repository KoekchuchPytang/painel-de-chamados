// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { criarChamadoRecente, renderizarApp } from '../testes/renderizar-app';

// Títulos dos cards na ordem em que aparecem na tela.
function titulosNaTela(): string[] {
  return screen
    .queryAllByRole('heading', { level: 3 })
    .map((h) => h.textContent ?? '');
}

afterEach(() => {
  cleanup();
  window.location.hash = '';
});

describe('página da lista', () => {
  it.each([
    [1, '1 chamado'],
    [2, '2 chamados'],
  ])('com %i chamado(s), o contador diz "%s"', (quantidade, texto) => {
    const chamados = Array.from({ length: quantidade }, (_, i) =>
      criarChamadoRecente({ id: `c${i}`, titulo: `Chamado ${i}` }),
    );
    renderizarApp({ chamados });
    expect(screen.getByText(texto)).toBeTruthy();
  });

  it('sem chamados, mostra a mensagem de vazio e o link para criar', () => {
    renderizarApp();
    expect(screen.getByText('Nenhum chamado cadastrado.')).toBeTruthy();
    const link = screen.getByRole('link', { name: 'Criar um chamado' });
    expect(link.getAttribute('href')).toBe('#/novo');
    expect(screen.getByText('0 chamados')).toBeTruthy();
  });

  it('com erro de leitura, mostra o texto de erro e não mostra a barra', () => {
    renderizarApp({ falharLeitura: true });
    expect(screen.getByRole('alert').textContent).toBe(
      'Não foi possível carregar os chamados. Tente novamente.',
    );
    expect(screen.queryByRole('search')).toBeNull();
  });

  // Cada filtro deixa na tela só o chamado que combina com ele.
  it.each([
    ['Status', 'Resolvido', 'Resolvido 1'],
    ['Categoria', 'Rede', 'Rede 1'],
    ['Prioridade', 'Alta', 'Alta 1'],
  ])(
    'o filtro %s = %s mostra só o chamado correspondente',
    async (rotulo, valor, tituloEsperado) => {
      renderizarApp({
        chamados: [
          criarChamadoRecente({
            id: 'a',
            titulo: 'Resolvido 1',
            status: 'Resolvido',
          }),
          criarChamadoRecente({ id: 'b', titulo: 'Rede 1', categoria: 'Rede' }),
          criarChamadoRecente({
            id: 'c',
            titulo: 'Alta 1',
            prioridade: 'Alta',
          }),
          criarChamadoRecente({ id: 'd', titulo: 'Outro' }),
        ],
      });
      await userEvent
        .setup()
        .selectOptions(screen.getByLabelText(rotulo), valor);
      expect(titulosNaTela()).toEqual([tituloEsperado]);
    },
  );

  it('a busca ignora acento e maiúsculas', async () => {
    renderizarApp({
      chamados: [
        criarChamadoRecente({ id: 'a', titulo: 'Impressão travada' }),
        criarChamadoRecente({ id: 'b', titulo: 'Sem rede' }),
      ],
    });
    await userEvent.setup().type(screen.getByLabelText('Buscar'), 'IMPRESSAO');
    expect(titulosNaTela()).toEqual(['Impressão travada']);
  });

  it('chamados Críticos aparecem no topo, mesmo sendo mais novos', () => {
    renderizarApp({
      chamados: [
        criarChamadoRecente({
          id: 'a',
          titulo: 'Baixa antiga',
          prioridade: 'Baixa',
          dataCriacao: new Date('2025-03-01T12:00:00Z'),
        }),
        criarChamadoRecente({
          id: 'b',
          titulo: 'Crítica nova',
          prioridade: 'Crítica',
          dataCriacao: new Date('2025-03-18T12:00:00Z'),
        }),
      ],
    });
    expect(titulosNaTela()).toEqual(['Crítica nova', 'Baixa antiga']);
  });

  it('texto com HTML aparece literal, sem criar elementos', () => {
    const { container } = renderizarApp({
      chamados: [
        criarChamadoRecente({ titulo: '<b>x</b>', solicitante: '<b>y</b>' }),
      ],
    });
    expect(screen.getByText('<b>x</b>')).toBeTruthy();
    expect(screen.getByText('<b>y</b>')).toBeTruthy();
    expect(container.querySelector('main b')).toBeNull();
  });

  it('mostra "Sem responsável" sem responsável e o nome quando há', () => {
    renderizarApp({
      chamados: [
        criarChamadoRecente({ id: 'a', titulo: 'A', responsavel: null }),
        criarChamadoRecente({ id: 'b', titulo: 'B', responsavel: 'Carlos' }),
      ],
    });
    const cards = screen.getAllByRole('article');
    expect(within(cards[0]).getByText('Sem responsável')).toBeTruthy();
    expect(within(cards[1]).getByText('Carlos')).toBeTruthy();
    expect(within(cards[1]).queryByText('Sem responsável')).toBeNull();
  });

  it('o link do card usa o id codificado', () => {
    renderizarApp({
      chamados: [
        criarChamadoRecente({ id: 'a?b#c', titulo: 'Com id estranho' }),
      ],
    });
    const link = screen.getByRole('link', { name: 'Com id estranho' });
    expect(link.getAttribute('href')).toBe('#/chamado/a%3Fb%23c');
  });

  it('mostra o aviso só no chamado parado há mais de 3 dias', () => {
    renderizarApp({
      chamados: [
        // Atualizado em 10/03; "agora" é 20/03: parado.
        criarChamadoRecente({
          id: 'a',
          titulo: 'Parado',
          dataAtualizacao: new Date('2025-03-10T12:00:00Z'),
        }),
        criarChamadoRecente({ id: 'b', titulo: 'Recente' }),
      ],
    });
    const avisos = screen.getAllByRole('status');
    expect(avisos).toHaveLength(1);
    expect(avisos[0].textContent).toBe('Parado há mais de 3 dias');
    const cardParado = screen.getAllByRole('article')[0];
    expect(within(cardParado).getByRole('status')).toBe(avisos[0]);
  });
});
