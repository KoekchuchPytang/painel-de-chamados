// Auxiliar dos testes de tela (não é um *.test.tsx).
// Monta a aplicação inteira com armazenamento em memória e data fixa,
// sem tocar no localStorage real.
import { render } from '@testing-library/react';
import { HashRouter } from 'react-router';
import { ProvedorApp } from '../contexto';
import type { Chamado } from '../domain/modelo-chamado';
import { Aplicacao } from '../pages/aplicacao';
import { CHAVE_CHAMADOS } from '../services/repositorio-chamados-local-storage';
import { criarRepositorioChamadosLocalStorage } from '../services/repositorio-chamados-local-storage';
import { criarSessao } from '../session/sessao';
import { criarPreferenciaTema } from '../session/tema';
import {
  criarArmazenamentoEmMemoria,
  criarChamadoDeTeste,
} from './auxiliares.js';

/** "Agora" dos testes: 20/03/2025, meio-dia (UTC). */
export const DATA_FIXA = new Date('2025-03-20T12:00:00Z');

/** Chamado de teste atualizado ontem (ou seja, NÃO parado). */
export function criarChamadoRecente(sobrescritas: Partial<Chamado> = {}) {
  return criarChamadoDeTeste({
    dataCriacao: new Date('2025-03-19T12:00:00Z'),
    dataAtualizacao: new Date('2025-03-19T12:00:00Z'),
    ...sobrescritas,
  });
}

type Opcoes = {
  chamados?: Chamado[];
  hash?: string; // rota inicial, ex.: '#/resumo'
  falharLeitura?: boolean; // faz o repositório lançar erro ao ler
  sistemaEscuro?: boolean; // simula a preferência de tema do sistema
};

/** Renderiza a aplicação e devolve também a sessão, o armazenamento da sessão e o repositório. */
export function renderizarApp({
  chamados = [],
  hash = '#/',
  falharLeitura = false,
  sistemaEscuro = false,
}: Opcoes = {}) {
  // Armazenamentos separados: um para os chamados e outro para a sessão.
  const armazenamentoChamados = criarArmazenamentoEmMemoria();
  const armazenamentoSessao = criarArmazenamentoEmMemoria();
  const armazenamentoTema = criarArmazenamentoEmMemoria();
  armazenamentoChamados.setItem(CHAVE_CHAMADOS, JSON.stringify(chamados));
  if (falharLeitura) {
    armazenamentoChamados.getItem = () => {
      throw new Error('falha de leitura simulada');
    };
  }
  const repositorio = criarRepositorioChamadosLocalStorage(
    armazenamentoChamados,
  );
  const sessao = criarSessao(armazenamentoSessao);
  // O data-tema vai para o <html> do jsdom; o tema do sistema é simulado.
  const preferenciaTema = criarPreferenciaTema(
    armazenamentoTema,
    document.documentElement,
    () => sistemaEscuro,
  );
  window.location.hash = hash;
  const resultado = render(
    <HashRouter>
      <ProvedorApp
        repositorio={repositorio}
        sessao={sessao}
        preferenciaTema={preferenciaTema}
        obterDataAtual={() => DATA_FIXA}
      >
        <Aplicacao />
      </ProvedorApp>
    </HashRouter>,
  );
  return {
    ...resultado,
    sessao,
    armazenamentoSessao,
    armazenamentoTema,
    repositorio,
  };
}
