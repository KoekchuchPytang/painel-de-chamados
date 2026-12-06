// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { criarPaginaNovo } from './pagina-novo.js';
import { montarHashDetalhe } from '../components/rotas.js';
import { criarRepositorioChamadosLocalStorage } from '../services/repositorio-chamados-local-storage.js';
import { criarSessao } from '../session/sessao.js';
import { criarArmazenamentoEmMemoria } from '../testes/auxiliares.js';

// Data fixa passada por parâmetro.
const DATA_FIXA = new Date('2025-03-10T12:00:00Z');

/** Monta página com repositório e sessão reais sobre armazenamento em memória. */
function montarPagina() {
  const repositorio = criarRepositorioChamadosLocalStorage(
    criarArmazenamentoEmMemoria(),
  );
  const sessao = criarSessao(criarArmazenamentoEmMemoria());
  const navegar = vi.fn();
  const pagina = criarPaginaNovo({
    repositorio,
    sessao,
    obterDataAtual: () => DATA_FIXA,
    navegar,
  });
  return { repositorio, sessao, navegar, ...pagina };
}

function preencherValido(elemento) {
  elemento.querySelector('#campo-titulo').value = 'Impressora parada';
  elemento.querySelector('#campo-descricao').value = 'Não imprime.';
  elemento.querySelector('#campo-categoria').value = 'Hardware';
  elemento.querySelector('#campo-prioridade').value = 'Alta';
}

function enviar(elemento) {
  elemento
    .querySelector('form')
    .dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
}

describe('criarPaginaNovo', () => {
  it('mostra o título "Novo chamado" e o formulário', () => {
    const { elemento } = montarPagina();

    expect(elemento.querySelector('h2').textContent).toBe('Novo chamado');
    expect(elemento.querySelector('form')).not.toBeNull();
  });

  it('com dados válidos, salva 1 vez e navega para o detalhe do id salvo', () => {
    const { elemento, repositorio, navegar } = montarPagina();
    const espiaoSalvar = vi.spyOn(repositorio, 'salvar');
    preencherValido(elemento);

    enviar(elemento);

    expect(espiaoSalvar).toHaveBeenCalledTimes(1);
    const salvo = espiaoSalvar.mock.results[0].value;
    expect(salvo.id).toBeTruthy();
    expect(navegar).toHaveBeenCalledTimes(1);
    expect(navegar).toHaveBeenCalledWith(montarHashDetalhe(salvo.id));
    expect(repositorio.listarTodos()).toHaveLength(1);
  });

  it('com dados inválidos, não salva nem navega', () => {
    const { elemento, repositorio, navegar } = montarPagina();
    const espiaoSalvar = vi.spyOn(repositorio, 'salvar');

    enviar(elemento);

    expect(espiaoSalvar).not.toHaveBeenCalled();
    expect(navegar).not.toHaveBeenCalled();
  });

  it('se salvar lançar erro, mantém valores, mostra alerta e não navega', () => {
    const { elemento, repositorio, navegar } = montarPagina();
    vi.spyOn(repositorio, 'salvar').mockImplementation(() => {
      throw new Error('falha ao gravar');
    });
    preencherValido(elemento);

    enviar(elemento);

    expect(navegar).not.toHaveBeenCalled();
    expect(elemento.querySelector('[role="alert"]').textContent).toBe(
      'Não foi possível salvar o chamado. Tente novamente.',
    );
    expect(elemento.querySelector('#campo-titulo').value).toBe(
      'Impressora parada',
    );
    expect(elemento.querySelector('#campo-prioridade').value).toBe('Alta');
  });

  it('o link Cancelar não salva nem navega por código', () => {
    const { elemento, repositorio, navegar } = montarPagina();
    const espiaoSalvar = vi.spyOn(repositorio, 'salvar');
    preencherValido(elemento);

    elemento.querySelector('a').click();

    expect(espiaoSalvar).not.toHaveBeenCalled();
    expect(navegar).not.toHaveBeenCalled();
  });

  it('destruir cancela a assinatura do formulário na sessão', () => {
    const { elemento, sessao, destruir } = montarPagina();

    destruir();
    sessao.selecionarUsuario('Carlos');

    expect(elemento.querySelector('#texto-solicitante').textContent).toBe(
      'Ana',
    );
  });
});
