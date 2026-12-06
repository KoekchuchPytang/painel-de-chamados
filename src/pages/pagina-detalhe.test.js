// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { criarPaginaDetalhe } from './pagina-detalhe.js';
import { criarRepositorioChamadosLocalStorage } from '../services/repositorio-chamados-local-storage.js';
import { criarSessao } from '../session/sessao.js';
import {
  criarArmazenamentoEmMemoria,
  criarChamadoDeTeste,
} from '../testes/auxiliares.js';
import { HASH_LISTA } from '../components/rotas.js';

const MENSAGEM_ERRO = 'Não foi possível carregar o chamado. Tente novamente.';

// Ids com caracteres especiais (já decodificados, como chegam do roteador).
const IDS_ESPECIAIS = [
  ['espaço', 'a b'],
  ['interrogação', 'a?b'],
  ['cerquilha', 'a#b'],
  ['porcentagem', '100%'],
  ['acento', 'ação'],
  ['e comercial', 'x&y=z'],
  ['aspas', 'a"b\'c'],
  ['tag', '<b>x</b>'],
];

/** Repositório e sessão reais sobre armazenamento em memória. */
function montarCenario() {
  const repositorio = criarRepositorioChamadosLocalStorage(
    criarArmazenamentoEmMemoria(),
  );
  const sessao = criarSessao(criarArmazenamentoEmMemoria());
  return { repositorio, sessao };
}

/** Repositório real cujo armazenamento falha ao ler (simula erro de leitura). */
function montarCenarioComErroDeLeitura() {
  const armazenamento = criarArmazenamentoEmMemoria();
  armazenamento.getItem = () => {
    throw new Error('falha de leitura');
  };
  return {
    repositorio: criarRepositorioChamadosLocalStorage(armazenamento),
    sessao: criarSessao(criarArmazenamentoEmMemoria()),
  };
}

/** Confere que a página tem exatamente um link para a lista. */
function linksParaLista(elemento) {
  return [...elemento.querySelectorAll('a')].filter(
    (a) => a.getAttribute('href') === HASH_LISTA,
  );
}

describe('criarPaginaDetalhe: chamado encontrado', () => {
  it('mostra todos os campos do chamado salvo', () => {
    const dependencias = montarCenario();
    const salvo = dependencias.repositorio.salvar(
      criarChamadoDeTeste({
        titulo: 'Impressora parada',
        descricao: 'Linha 1\nLinha 2',
        categoria: 'Hardware',
        solicitante: 'Ana',
        responsavel: 'Bruno',
        comentarios: [
          { autor: 'Ana', texto: 'a', data: new Date('2025-03-10T12:00:00Z') },
          {
            autor: 'Bruno',
            texto: 'b',
            data: new Date('2025-03-10T13:00:00Z'),
          },
        ],
      }),
    );
    const { elemento } = criarPaginaDetalhe(dependencias, salvo.id);
    const texto = (nome) =>
      elemento.querySelector(`[data-campo="${nome}"]`).textContent;
    expect(elemento.querySelector('h2').textContent).toBe('Impressora parada');
    expect(texto('descricao')).toBe('Linha 1\nLinha 2');
    expect(texto('categoria')).toBe('Hardware');
    expect(texto('solicitante')).toBe('Ana');
    expect(texto('responsavel')).toBe('Bruno');
    expect(texto('comentarios')).toBe('Comentários: 2');
    expect(texto('dataCriacao')).toMatch(/^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/);
  });

  it('mostra "Sem responsável" quando o chamado salvo não tem responsável', () => {
    const dependencias = montarCenario();
    const salvo = dependencias.repositorio.salvar(
      criarChamadoDeTeste({ responsavel: null }),
    );
    const { elemento } = criarPaginaDetalhe(dependencias, salvo.id);
    expect(
      elemento.querySelector('[data-campo="responsavel"]').textContent,
    ).toBe('Sem responsável');
  });

  it('mostra só o chamado pedido quando há vários', () => {
    const dependencias = montarCenario();
    dependencias.repositorio.salvar(criarChamadoDeTeste({ titulo: 'Outro' }));
    const alvo = dependencias.repositorio.salvar(
      criarChamadoDeTeste({ titulo: 'Alvo' }),
    );
    const { elemento } = criarPaginaDetalhe(dependencias, alvo.id);
    expect(elemento.querySelector('h2').textContent).toBe('Alvo');
    expect(elemento.querySelectorAll('.detalhe-chamado')).toHaveLength(1);
  });

  it('lê o repositório exatamente 1 vez, com o id recebido', () => {
    const dependencias = montarCenario();
    const salvo = dependencias.repositorio.salvar(criarChamadoDeTeste());
    const espiao = vi.spyOn(dependencias.repositorio, 'buscarPorId');
    criarPaginaDetalhe(dependencias, salvo.id);
    expect(espiao).toHaveBeenCalledTimes(1);
    expect(espiao).toHaveBeenCalledWith(salvo.id);
  });

  it('não tem campo nem botão de comentar, nem alerta', () => {
    const dependencias = montarCenario();
    const salvo = dependencias.repositorio.salvar(criarChamadoDeTeste());
    const { elemento } = criarPaginaDetalhe(dependencias, salvo.id);
    expect(
      elemento.querySelector('textarea, input, select, button, form'),
    ).toBeNull();
    expect(elemento.querySelector('[role="alert"]')).toBeNull();
  });

  it('tem um link para a lista', () => {
    const dependencias = montarCenario();
    const salvo = dependencias.repositorio.salvar(criarChamadoDeTeste());
    const { elemento } = criarPaginaDetalhe(dependencias, salvo.id);
    expect(linksParaLista(elemento)).toHaveLength(1);
  });

  it('mostra o texto do chamado salvo como texto literal', () => {
    const dependencias = montarCenario();
    const carga = '<img src=x onerror=alert(1)>';
    const salvo = dependencias.repositorio.salvar(
      criarChamadoDeTeste({ titulo: carga, descricao: '<b>x</b>\n<i>y</i>' }),
    );
    const { elemento } = criarPaginaDetalhe(dependencias, salvo.id);
    expect(elemento.querySelector('h2').textContent).toBe(carga);
    expect(elemento.querySelector('[data-campo="descricao"]').textContent).toBe(
      '<b>x</b>\n<i>y</i>',
    );
    expect(elemento.querySelector('img, b, i, script')).toBeNull();
  });
});

describe('criarPaginaDetalhe: chamado inexistente', () => {
  it('mostra "Chamado não encontrado." sem dados do chamado', () => {
    const dependencias = montarCenario();
    dependencias.repositorio.salvar(criarChamadoDeTeste());
    const { elemento } = criarPaginaDetalhe(dependencias, 'nao-existe');
    expect(elemento.textContent).toContain('Chamado não encontrado.');
    expect(elemento.querySelector('.detalhe-chamado')).toBeNull();
    expect(elemento.querySelector('h2')).toBeNull();
    expect(elemento.querySelector('[role="alert"]')).toBeNull();
  });

  it('não mostra ações (região de ações vazia)', () => {
    const { elemento } = criarPaginaDetalhe(montarCenario(), 'nao-existe');
    expect(elemento.querySelector('.regiao-acoes').children).toHaveLength(0);
    expect(elemento.querySelector('button')).toBeNull();
  });

  it('tem um link para a lista', () => {
    const { elemento } = criarPaginaDetalhe(montarCenario(), 'nao-existe');
    expect(linksParaLista(elemento)).toHaveLength(1);
  });

  it('lê o repositório exatamente 1 vez', () => {
    const dependencias = montarCenario();
    const espiao = vi.spyOn(dependencias.repositorio, 'buscarPorId');
    criarPaginaDetalhe(dependencias, 'nao-existe');
    expect(espiao).toHaveBeenCalledTimes(1);
  });

  it.each(IDS_ESPECIAIS)(
    'id com %s é repassado intacto ao repositório e mostra "não encontrado"',
    (_nome, id) => {
      const dependencias = montarCenario();
      const espiao = vi.spyOn(dependencias.repositorio, 'buscarPorId');
      const { elemento } = criarPaginaDetalhe(dependencias, id);
      expect(espiao).toHaveBeenCalledTimes(1);
      expect(espiao).toHaveBeenCalledWith(id);
      expect(elemento.textContent).toContain('Chamado não encontrado.');
      expect(linksParaLista(elemento)).toHaveLength(1);
    },
  );
});

describe('criarPaginaDetalhe: erro de leitura', () => {
  it('mostra alerta com a mensagem e não mostra dados', () => {
    const { elemento } = criarPaginaDetalhe(
      montarCenarioComErroDeLeitura(),
      'qualquer',
    );
    const alerta = elemento.querySelector('[role="alert"]');
    expect(alerta).not.toBeNull();
    expect(alerta.textContent).toBe(MENSAGEM_ERRO);
    expect(elemento.querySelector('.detalhe-chamado')).toBeNull();
    expect(elemento.textContent).not.toContain('Chamado não encontrado.');
  });

  it('não mostra ações', () => {
    const { elemento } = criarPaginaDetalhe(
      montarCenarioComErroDeLeitura(),
      'qualquer',
    );
    expect(elemento.querySelector('.regiao-acoes').children).toHaveLength(0);
    expect(elemento.querySelector('button')).toBeNull();
  });

  it('tem um link para a lista', () => {
    const { elemento } = criarPaginaDetalhe(
      montarCenarioComErroDeLeitura(),
      'qualquer',
    );
    expect(linksParaLista(elemento)).toHaveLength(1);
  });

  it('não lança erro para fora da página e lê 1 vez', () => {
    const dependencias = montarCenarioComErroDeLeitura();
    const espiao = vi.spyOn(dependencias.repositorio, 'buscarPorId');
    expect(() => criarPaginaDetalhe(dependencias, 'x')).not.toThrow();
    expect(espiao).toHaveBeenCalledTimes(1);
  });
});

describe('criarPaginaDetalhe: destruir', () => {
  it('devolve destruir que pode ser chamado sem erro', () => {
    const { destruir } = criarPaginaDetalhe(montarCenario(), 'x');
    expect(() => destruir()).not.toThrow();
  });
});
