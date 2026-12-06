// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { criarFormularioNovoChamado } from './formulario-novo-chamado.js';
import { CATEGORIAS, PRIORIDADES } from '../domain/constantes.js';
import { criarSessao } from '../session/sessao.js';
import { criarArmazenamentoEmMemoria } from '../testes/auxiliares.js';

// Data fixa: as funções que dependem de data recebem a data como parâmetro.
const DATA_FIXA = new Date('2025-03-10T12:00:00Z');

const MENSAGEM_FALHA = 'Não foi possível salvar o chamado. Tente novamente.';

/**
 * Monta o formulário com sessão real em memória e espiões nas dependências.
 * @param {{ aoCriar?: Function }} [opcoes]
 */
function montarFormulario({ aoCriar = vi.fn() } = {}) {
  const sessao = criarSessao(criarArmazenamentoEmMemoria());
  const obterDataAtual = vi.fn(() => DATA_FIXA);
  const formulario = criarFormularioNovoChamado({
    sessao,
    obterDataAtual,
    aoCriar,
  });
  return { sessao, obterDataAtual, aoCriar, ...formulario };
}

/** Preenche os quatro campos editáveis com dados válidos. */
function preencherValido(elemento, sobrescritas = {}) {
  const valores = {
    titulo: 'Impressora parada',
    descricao: 'A impressora do 2º andar não imprime.',
    categoria: 'Hardware',
    prioridade: 'Alta',
    ...sobrescritas,
  };
  elemento.querySelector('#campo-titulo').value = valores.titulo;
  elemento.querySelector('#campo-descricao').value = valores.descricao;
  elemento.querySelector('#campo-categoria').value = valores.categoria;
  elemento.querySelector('#campo-prioridade').value = valores.prioridade;
}

/** Dispara um submit cancelável e devolve o evento. */
function enviar(elemento) {
  const evento = new Event('submit', { cancelable: true, bubbles: true });
  elemento.dispatchEvent(evento);
  return evento;
}

/** Textos das opções de um select, na ordem. */
function valoresDasOpcoes(select) {
  return [...select.options].map((opcao) => opcao.value);
}

describe('criarFormularioNovoChamado - estrutura', () => {
  it('tem os 4 campos editáveis e o botão "Criar chamado"', () => {
    const { elemento } = montarFormulario();

    expect(elemento.querySelectorAll('input')).toHaveLength(1);
    expect(elemento.querySelectorAll('textarea')).toHaveLength(1);
    expect(elemento.querySelectorAll('select')).toHaveLength(2);
    const botao = elemento.querySelector('button[type="submit"]');
    expect(botao.textContent).toBe('Criar chamado');
  });

  it.each([
    ['campo-titulo', 'Título'],
    ['campo-descricao', 'Descrição'],
    ['campo-categoria', 'Categoria'],
    ['campo-prioridade', 'Prioridade'],
  ])('o campo %s tem label "%s" ligado por for/id', (id, texto) => {
    const { elemento } = montarFormulario();

    const label = elemento.querySelector(`label[for="${id}"]`);
    expect(label).not.toBeNull();
    expect(label.textContent).toBe(texto);
    expect(elemento.querySelector(`#${id}`)).not.toBeNull();
  });

  it.each([
    ['#campo-categoria', CATEGORIAS],
    ['#campo-prioridade', PRIORIDADES],
  ])(
    'o select %s lista as opções do domínio na ordem',
    (seletor, esperados) => {
      const { elemento } = montarFormulario();
      const select = elemento.querySelector(seletor);

      // A primeira opção é a inicial vazia; as demais seguem o domínio.
      expect(valoresDasOpcoes(select)).toEqual(['', ...esperados]);
    },
  );

  it.each([['#campo-categoria'], ['#campo-prioridade']])(
    'o select %s começa com a opção inicial vazia selecionada',
    (seletor) => {
      const { elemento } = montarFormulario();
      const select = elemento.querySelector(seletor);

      expect(select.value).toBe('');
      expect(select.selectedIndex).toBe(0);
    },
  );

  it('mostra o solicitante como texto, sem campo para digitar o nome', () => {
    const { elemento } = montarFormulario();

    expect(elemento.querySelector('#texto-solicitante').textContent).toBe(
      'Ana',
    );
    // Só existe 1 input (o título): nenhum campo de nome.
    expect(elemento.querySelector('input[name="solicitante"]')).toBeNull();
    expect(elemento.querySelectorAll('input')).toHaveLength(1);
  });

  it('o nome do solicitante acompanha a troca de usuário', () => {
    const { elemento, sessao } = montarFormulario();

    sessao.selecionarUsuario('Carlos');

    expect(elemento.querySelector('#texto-solicitante').textContent).toBe(
      'Carlos',
    );
  });

  it('destruir cancela a assinatura da sessão', () => {
    const { elemento, sessao, destruir } = montarFormulario();

    destruir();
    sessao.selecionarUsuario('Diego');

    expect(elemento.querySelector('#texto-solicitante').textContent).toBe(
      'Ana',
    );
  });

  it('o link Cancelar aponta para #/ e não cria nem lê data', () => {
    const { elemento, aoCriar, obterDataAtual } = montarFormulario();
    preencherValido(elemento);

    const link = elemento.querySelector('a');
    expect(link.textContent).toBe('Cancelar');
    expect(link.getAttribute('href')).toBe('#/');

    link.click();

    expect(aoCriar).not.toHaveBeenCalled();
    expect(obterDataAtual).not.toHaveBeenCalled();
  });
});

describe('criarFormularioNovoChamado - envio', () => {
  it('chama preventDefault no envio', () => {
    const { elemento } = montarFormulario();
    preencherValido(elemento);

    expect(enviar(elemento).defaultPrevented).toBe(true);
  });

  it('com dados válidos, chama aoCriar uma vez com o chamado montado', () => {
    const { elemento, aoCriar, sessao } = montarFormulario();
    sessao.selecionarUsuario('Beatriz');
    preencherValido(elemento);

    enviar(elemento);

    expect(aoCriar).toHaveBeenCalledTimes(1);
    const chamado = aoCriar.mock.calls[0][0];
    expect(chamado.titulo).toBe('Impressora parada');
    expect(chamado.categoria).toBe('Hardware');
    expect(chamado.prioridade).toBe('Alta');
    expect(chamado.solicitante).toBe('Beatriz');
    expect(chamado.status).toBe('Aberto');
  });

  it('usa a data fixa de obterDataAtual (lida uma vez) nas datas do chamado', () => {
    const { elemento, aoCriar, obterDataAtual } = montarFormulario();
    preencherValido(elemento);

    enviar(elemento);

    expect(obterDataAtual).toHaveBeenCalledTimes(1);
    const chamado = aoCriar.mock.calls[0][0];
    expect(chamado.dataCriacao.getTime()).toBe(DATA_FIXA.getTime());
    expect(chamado.dataAtualizacao.getTime()).toBe(DATA_FIXA.getTime());
  });

  it.each([
    ['título vazio', { titulo: '' }],
    ['descrição vazia', { descricao: '' }],
    ['categoria não escolhida', { categoria: '' }],
    ['prioridade não escolhida', { prioridade: '' }],
  ])('com %s, não chama aoCriar e mantém os valores', (_nome, invalido) => {
    const { elemento, aoCriar } = montarFormulario();
    const valores = {
      titulo: 'Impressora parada',
      descricao: 'Sem papel',
      categoria: 'Rede',
      prioridade: 'Baixa',
      ...invalido,
    };
    preencherValido(elemento, valores);

    enviar(elemento);

    expect(aoCriar).not.toHaveBeenCalled();
    expect(elemento.querySelector('#campo-titulo').value).toBe(valores.titulo);
    expect(elemento.querySelector('#campo-descricao').value).toBe(
      valores.descricao,
    );
    expect(elemento.querySelector('#campo-categoria').value).toBe(
      valores.categoria,
    );
    expect(elemento.querySelector('#campo-prioridade').value).toBe(
      valores.prioridade,
    );
  });

  it('sem falha, não mostra role="alert"', () => {
    const { elemento } = montarFormulario();
    preencherValido(elemento);

    enviar(elemento);

    expect(elemento.querySelector('[role="alert"]')).toBeNull();
  });

  it('se aoCriar lançar erro, mostra o alerta e mantém os valores', () => {
    const aoCriar = vi.fn(() => {
      throw new Error('armazenamento cheio');
    });
    const { elemento } = montarFormulario({ aoCriar });
    preencherValido(elemento, {
      titulo: 'Sem rede',
      descricao: 'Wi-Fi caiu',
      categoria: 'Rede',
      prioridade: 'Crítica',
    });

    enviar(elemento);

    const alerta = elemento.querySelector('[role="alert"]');
    expect(alerta).not.toBeNull();
    expect(alerta.textContent).toBe(MENSAGEM_FALHA);
    expect(elemento.querySelector('#campo-titulo').value).toBe('Sem rede');
    expect(elemento.querySelector('#campo-descricao').value).toBe('Wi-Fi caiu');
    expect(elemento.querySelector('#campo-categoria').value).toBe('Rede');
    expect(elemento.querySelector('#campo-prioridade').value).toBe('Crítica');
  });

  it('um novo envio com sucesso remove o alerta de falha anterior', () => {
    const aoCriar = vi
      .fn()
      .mockImplementationOnce(() => {
        throw new Error('falha');
      })
      .mockImplementation(() => {});
    const { elemento } = montarFormulario({ aoCriar });
    preencherValido(elemento);

    enviar(elemento);
    expect(elemento.querySelectorAll('[role="alert"]')).toHaveLength(1);

    enviar(elemento);
    expect(elemento.querySelector('[role="alert"]')).toBeNull();
    expect(aoCriar).toHaveBeenCalledTimes(2);
  });
});
