// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { montarAplicacao } from './aplicacao.js';
import { criarCasca } from '../components/casca.js';
import { criarRepositorioChamadosLocalStorage } from '../services/repositorio-chamados-local-storage.js';
import { criarSessao } from '../session/sessao.js';
import {
  criarArmazenamentoEmMemoria,
  criarChamadoDeTeste,
} from '../testes/auxiliares.js';

/**
 * Sessão real (sobre armazenamento em memória) que também conta
 * quantos ouvintes estão registrados agora.
 */
function criarSessaoContadora() {
  const sessao = criarSessao(criarArmazenamentoEmMemoria());
  const original = sessao.aoMudarUsuario;
  const contagem = { registros: 0, cancelamentos: 0 };
  sessao.aoMudarUsuario = (ouvinte) => {
    contagem.registros += 1;
    const cancelarOriginal = original(ouvinte);
    let cancelado = false;
    return () => {
      if (!cancelado) {
        cancelado = true;
        contagem.cancelamentos += 1;
      }
      cancelarOriginal();
    };
  };
  sessao.ativos = () => contagem.registros - contagem.cancelamentos;
  return sessao;
}

/** Aplicações montadas no teste, para encerrar no afterEach. */
const aplicacoesAbertas = [];

/** Monta a aplicação em um #app novo, com o hash informado. */
function montar(hashInicial, titulos = []) {
  window.location.hash = hashInicial;
  const repositorio = criarRepositorioChamadosLocalStorage(
    criarArmazenamentoEmMemoria(),
  );
  for (const titulo of titulos) {
    repositorio.salvar(criarChamadoDeTeste({ titulo }));
  }
  const sessao = criarSessaoContadora();
  const raiz = document.createElement('div');
  raiz.id = 'app';
  const aplicacao = montarAplicacao({
    raiz,
    repositorio,
    sessao,
    janela: window,
  });
  aplicacoesAbertas.push(aplicacao);
  return { aplicacao, raiz, repositorio, sessao };
}

/** Quantos ouvintes só a casca registra (referência para a Property 18). */
function contarOuvintesDaCasca() {
  const sessao = criarSessaoContadora();
  criarCasca({ sessao });
  return sessao.ativos();
}

afterEach(() => {
  for (const aplicacao of aplicacoesAbertas) {
    aplicacao.parar();
  }
  aplicacoesAbertas.length = 0;
  window.location.hash = '';
});

describe('montarAplicacao', () => {
  it('coloca em #app uma casca com um <main> contendo exatamente uma página', () => {
    const { raiz } = montar('#/');

    expect(raiz.children).toHaveLength(1);
    expect(raiz.firstElementChild.classList).toContain('casca');
    const mains = raiz.querySelectorAll('main');
    expect(mains).toHaveLength(1);
    expect(mains[0].children).toHaveLength(1);
  });

  it('com hash válido já presente ao iniciar, mostra a página dessa rota', () => {
    const { raiz } = montar('#/', ['Impressora quebrada', 'Sem internet']);

    const titulos = [...raiz.querySelectorAll('.card-titulo')].map((t) =>
      t.textContent.trim(),
    );
    expect(titulos).toEqual(['Impressora quebrada', 'Sem internet']);
  });

  it('hash com "%" malformado mostra "não encontrada" sem consultar o repositório', () => {
    window.location.hash = '#/chamado/%E0%A4%A';
    const repositorio = criarRepositorioChamadosLocalStorage(
      criarArmazenamentoEmMemoria(),
    );
    const espiaoListar = vi.spyOn(repositorio, 'listarTodos');
    const espiaoBuscar = vi.spyOn(repositorio, 'buscarPorId');
    const raiz = document.createElement('div');
    aplicacoesAbertas.push(
      montarAplicacao({
        raiz,
        repositorio,
        sessao: criarSessaoContadora(),
        janela: window,
      }),
    );

    expect(raiz.querySelector('main').textContent).toContain(
      'Página não encontrada.',
    );
    expect(espiaoListar).not.toHaveBeenCalled();
    expect(espiaoBuscar).not.toHaveBeenCalled();
  });

  it('parar cancela todos os ouvintes da sessão (casca e página)', () => {
    const { aplicacao, sessao } = montar('#/');
    expect(sessao.ativos()).toBeGreaterThan(0);

    aplicacao.parar();

    expect(sessao.ativos()).toBe(0);
  });

  // Property 18: trocar de página cancela as inscrições da página anterior.
  // Validates: Requirements 1.4, 2.4, 13.11
  it.each([
    ['lista para rota inválida', ['#/', '#/invalida']],
    ['rota inválida para lista', ['#/invalida', '#/']],
    ['lista para #/novo', ['#/', '#/novo']],
    ['lista para detalhe', ['#/', '#/chamado/abc']],
    ['detalhe para lista e #/novo', ['#/chamado/abc', '#/', '#/novo']],
  ])(
    'Property 18: navegação %s deixa só os ouvintes da casca e da página atual',
    (_nome, hashes) => {
      const { raiz, sessao } = montar(hashes[0]);
      // A lista não assina a sessão; a página de novo chamado assina 1 vez.
      const ouvintesDaCasca = contarOuvintesDaCasca();
      const terminouEmNovo = hashes[hashes.length - 1] === '#/novo';
      const areaPrincipal = raiz.querySelector('main');

      hashes.slice(1).forEach((hash) => {
        window.location.hash = hash;
        // Sem esperar hashchange: dispara a renderização do roteador diretamente.
        window.dispatchEvent(new window.HashChangeEvent('hashchange'));
      });

      expect(raiz.querySelectorAll('main')).toHaveLength(1);
      expect(raiz.querySelector('main')).toBe(areaPrincipal);
      expect(areaPrincipal.children).toHaveLength(1);
      expect(sessao.ativos()).toBe(ouvintesDaCasca + (terminouEmNovo ? 1 : 0));
    },
  );
});

describe('index.html', () => {
  // O vitest roda na raiz do projeto, então o caminho é relativo a ela.
  const html = readFileSync('index.html', 'utf-8');

  it('declara o idioma pt-BR', () => {
    expect(html).toContain('lang="pt-BR"');
  });

  it('contém o elemento #app', () => {
    expect(html).toContain('id="app"');
  });
});
