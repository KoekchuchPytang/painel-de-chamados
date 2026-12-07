// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { Status } from '../domain/constantes.js';
import { criarChamadoDeTeste } from '../testes/auxiliares.js';
import { criarCardChamado } from './card-chamado.js';
import { criarDetalheChamado } from './detalhe-chamado.js';

// Data atual fixa, entregue por parâmetro como na aplicação.
const obterDataAtual = () => new Date('2026-03-10T12:00:00.000Z');

// Última atualização 5 dias antes da data atual (parado) e 1 dia antes (recente).
const ANTIGA = new Date('2026-03-05T12:00:00.000Z');
const RECENTE = new Date('2026-03-09T12:00:00.000Z');

const TEXTO = 'Parado há mais de 3 dias';

// Os dois componentes recebem os mesmos argumentos, então testamos os dois juntos.
const COMPONENTES = [
  ['card', criarCardChamado],
  ['detalhe', criarDetalheChamado],
];

describe('aviso de chamado parado', () => {
  it.each(COMPONENTES)('%s mostra o aviso em chamado parado', (_n, criar) => {
    const chamado = criarChamadoDeTeste({
      status: Status.ABERTO,
      dataAtualizacao: ANTIGA,
    });
    const elemento = criar(chamado, obterDataAtual);

    // O aviso é texto, não só cor.
    expect(
      elemento.querySelector('[data-campo="aviso-parado"]').textContent,
    ).toBe(TEXTO);
  });

  it('card não mostra aviso em chamado recente', () => {
    const chamado = criarChamadoDeTeste({
      status: Status.EM_ANDAMENTO,
      dataAtualizacao: RECENTE,
    });
    const card = criarCardChamado(chamado, obterDataAtual);

    expect(card.querySelector('[data-campo="aviso-parado"]')).toBeNull();
  });

  it.each([
    ['Resolvido', Status.RESOLVIDO],
    ['Fechado', Status.FECHADO],
  ])('detalhe não mostra aviso em chamado %s antigo', (_nome, status) => {
    const chamado = criarChamadoDeTeste({ status, dataAtualizacao: ANTIGA });
    const detalhe = criarDetalheChamado(chamado, obterDataAtual);

    expect(detalhe.querySelector('[data-campo="aviso-parado"]')).toBeNull();
  });
});
