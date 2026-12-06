// @vitest-environment jsdom
// Testes de exemplo da barra de filtros, busca e ordenação.

import { describe, it, expect, vi } from 'vitest';
import { criarBarraControles } from './barra-controles.js';
import { FILTROS_VAZIOS } from '../domain/filtragem-chamados.js';
import { Ordenacao } from '../domain/ordenacao-chamados.js';

/** Estado inicial padrão da página de lista. */
function estadoPadrao() {
  return {
    filtros: { ...FILTROS_VAZIOS },
    termoBusca: '',
    ordenacao: Ordenacao.MAIS_ANTIGO_PRIMEIRO,
  };
}

/** Cria a barra com um aoMudar espião e a coloca no documento. */
function montar(estadoInicial = estadoPadrao()) {
  const aoMudar = vi.fn();
  const { elemento } = criarBarraControles({ estadoInicial, aoMudar });
  document.body.replaceChildren(elemento);
  return { elemento, aoMudar };
}

/** Lê [valor, texto] de cada opção de um select. */
function lerOpcoes(select) {
  return Array.from(select.options).map((opcao) => [
    opcao.value,
    opcao.textContent,
  ]);
}

describe('criarBarraControles', () => {
  describe('estrutura', () => {
    it('é um div com role="search", fora de qualquer form', () => {
      const { elemento } = montar();
      expect(elemento.tagName).toBe('DIV');
      expect(elemento.getAttribute('role')).toBe('search');
      expect(elemento.closest('form')).toBeNull();
      expect(elemento.querySelector('form')).toBeNull();
    });

    it.each([
      ['campo-busca', 'Buscar'],
      ['filtro-status', 'Status'],
      ['filtro-categoria', 'Categoria'],
      ['filtro-prioridade', 'Prioridade'],
      ['ordenacao', 'Ordenar por'],
    ])('o controle #%s tem um label for="%s" com o texto "%s"', (id, texto) => {
      const { elemento } = montar();
      const label = elemento.querySelector(`label[for="${id}"]`);
      expect(label).not.toBeNull();
      expect(label.textContent).toBe(texto);
      expect(elemento.querySelector(`#${id}`)).not.toBeNull();
    });

    it('o campo de busca é um input type="search"', () => {
      const { elemento } = montar();
      const campo = elemento.querySelector('#campo-busca');
      expect(campo.tagName).toBe('INPUT');
      expect(campo.type).toBe('search');
    });
  });

  describe('opções dos selects', () => {
    it.each([
      [
        'filtro-status',
        [
          ['', 'Todos'],
          ['Aberto', 'Aberto'],
          ['Em andamento', 'Em andamento'],
          ['Resolvido', 'Resolvido'],
          ['Fechado', 'Fechado'],
        ],
      ],
      [
        'filtro-categoria',
        [
          ['', 'Todas'],
          ['Hardware', 'Hardware'],
          ['Software', 'Software'],
          ['Rede', 'Rede'],
          ['Acesso', 'Acesso'],
          ['Outros', 'Outros'],
        ],
      ],
      [
        'filtro-prioridade',
        [
          ['', 'Todas'],
          ['Baixa', 'Baixa'],
          ['Média', 'Média'],
          ['Alta', 'Alta'],
          ['Crítica', 'Crítica'],
        ],
      ],
      [
        'ordenacao',
        [
          [Ordenacao.MAIS_ANTIGO_PRIMEIRO, 'Mais antigo primeiro'],
          [Ordenacao.MAIS_RECENTE_PRIMEIRO, 'Mais recente primeiro'],
        ],
      ],
    ])('#%s tem as opções, na ordem esperada', (id, esperado) => {
      const { elemento } = montar();
      expect(lerOpcoes(elemento.querySelector(`#${id}`))).toEqual(esperado);
    });

    it.each(['filtro-status', 'filtro-categoria', 'filtro-prioridade'])(
      '#%s começa com a opção vazia (value="")',
      (id) => {
        const { elemento } = montar();
        expect(elemento.querySelector(`#${id}`).options[0].value).toBe('');
      },
    );

    it('a ordenação não tem opção vazia', () => {
      const { elemento } = montar();
      const valores = lerOpcoes(elemento.querySelector('#ordenacao')).map(
        ([valor]) => valor,
      );
      expect(valores).not.toContain('');
    });
  });

  describe('estado inicial', () => {
    it.each([
      ['filtro-status', ''],
      ['filtro-categoria', ''],
      ['filtro-prioridade', ''],
      ['campo-busca', ''],
      ['ordenacao', Ordenacao.MAIS_ANTIGO_PRIMEIRO],
    ])('com o estado padrão, #%s começa com valor "%s"', (id, esperado) => {
      const { elemento } = montar();
      expect(elemento.querySelector(`#${id}`).value).toBe(esperado);
    });

    it('mostra os valores do estado inicial recebido', () => {
      const { elemento } = montar({
        filtros: { status: 'Resolvido', categoria: 'Rede', prioridade: 'Alta' },
        termoBusca: 'impressora',
        ordenacao: Ordenacao.MAIS_RECENTE_PRIMEIRO,
      });
      expect(elemento.querySelector('#filtro-status').value).toBe('Resolvido');
      expect(elemento.querySelector('#filtro-categoria').value).toBe('Rede');
      expect(elemento.querySelector('#filtro-prioridade').value).toBe('Alta');
      expect(elemento.querySelector('#campo-busca').value).toBe('impressora');
      expect(elemento.querySelector('#ordenacao').value).toBe(
        Ordenacao.MAIS_RECENTE_PRIMEIRO,
      );
    });

    it('não chama aoMudar ao ser criada', () => {
      const { aoMudar } = montar();
      expect(aoMudar).not.toHaveBeenCalled();
    });
  });

  describe('aoMudar', () => {
    it.each([
      [
        'filtro-status',
        'Fechado',
        {
          filtros: { status: 'Fechado', categoria: '', prioridade: '' },
          termoBusca: '',
          ordenacao: Ordenacao.MAIS_ANTIGO_PRIMEIRO,
        },
      ],
      [
        'filtro-categoria',
        'Software',
        {
          filtros: { status: '', categoria: 'Software', prioridade: '' },
          termoBusca: '',
          ordenacao: Ordenacao.MAIS_ANTIGO_PRIMEIRO,
        },
      ],
      [
        'filtro-prioridade',
        'Crítica',
        {
          filtros: { status: '', categoria: '', prioridade: 'Crítica' },
          termoBusca: '',
          ordenacao: Ordenacao.MAIS_ANTIGO_PRIMEIRO,
        },
      ],
      [
        'ordenacao',
        Ordenacao.MAIS_RECENTE_PRIMEIRO,
        {
          filtros: { status: '', categoria: '', prioridade: '' },
          termoBusca: '',
          ordenacao: Ordenacao.MAIS_RECENTE_PRIMEIRO,
        },
      ],
    ])(
      'evento change em #%s (%s) chama aoMudar uma vez com o estado lido',
      (id, valor, estadoEsperado) => {
        const { elemento, aoMudar } = montar();
        const select = elemento.querySelector(`#${id}`);
        select.value = valor;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        expect(aoMudar).toHaveBeenCalledTimes(1);
        expect(aoMudar).toHaveBeenCalledWith(estadoEsperado);
      },
    );

    it('evento input na busca chama aoMudar uma vez com o texto digitado', () => {
      const { elemento, aoMudar } = montar();
      const campo = elemento.querySelector('#campo-busca');
      campo.value = 'wifi';
      campo.dispatchEvent(new Event('input', { bubbles: true }));
      expect(aoMudar).toHaveBeenCalledTimes(1);
      expect(aoMudar).toHaveBeenCalledWith({
        filtros: { status: '', categoria: '', prioridade: '' },
        termoBusca: 'wifi',
        ordenacao: Ordenacao.MAIS_ANTIGO_PRIMEIRO,
      });
    });

    it('lê todos os controles no momento da mudança, não só o que mudou', () => {
      const { elemento, aoMudar } = montar();
      elemento.querySelector('#filtro-status').value = 'Aberto';
      elemento.querySelector('#filtro-categoria').value = 'Rede';
      elemento.querySelector('#filtro-prioridade').value = 'Baixa';
      elemento.querySelector('#ordenacao').value =
        Ordenacao.MAIS_RECENTE_PRIMEIRO;
      const campo = elemento.querySelector('#campo-busca');
      campo.value = 'cabo';
      campo.dispatchEvent(new Event('input', { bubbles: true }));
      expect(aoMudar).toHaveBeenCalledWith({
        filtros: { status: 'Aberto', categoria: 'Rede', prioridade: 'Baixa' },
        termoBusca: 'cabo',
        ordenacao: Ordenacao.MAIS_RECENTE_PRIMEIRO,
      });
    });

    it('entrega um objeto novo a cada chamada', () => {
      const { elemento, aoMudar } = montar();
      const select = elemento.querySelector('#filtro-status');
      select.value = 'Aberto';
      select.dispatchEvent(new Event('change', { bubbles: true }));
      select.dispatchEvent(new Event('change', { bubbles: true }));
      const [primeiro] = aoMudar.mock.calls[0];
      const [segundo] = aoMudar.mock.calls[1];
      expect(primeiro).not.toBe(segundo);
      expect(primeiro.filtros).not.toBe(segundo.filtros);
      // Mudar um objeto entregue não afeta o estado seguinte.
      primeiro.filtros.status = 'Fechado';
      expect(segundo.filtros.status).toBe('Aberto');
    });

    it('não chama aoMudar para eventos que a barra não escuta', () => {
      const { elemento, aoMudar } = montar();
      // input nos selects e change na busca não são os eventos esperados.
      elemento
        .querySelector('#filtro-status')
        .dispatchEvent(new Event('input', { bubbles: true }));
      elemento
        .querySelector('#campo-busca')
        .dispatchEvent(new Event('change', { bubbles: true }));
      expect(aoMudar).not.toHaveBeenCalled();
    });
  });

  describe('campo de busca', () => {
    it('Enter no campo de busca não envia nada nem chama aoMudar', () => {
      const { elemento, aoMudar } = montar();
      const aoEnviar = vi.fn();
      document.addEventListener('submit', aoEnviar);
      const campo = elemento.querySelector('#campo-busca');
      campo.value = 'teste';
      const evento = new KeyboardEvent('keydown', {
        key: 'Enter',
        bubbles: true,
        cancelable: true,
      });
      campo.dispatchEvent(evento);
      document.removeEventListener('submit', aoEnviar);
      expect(aoEnviar).not.toHaveBeenCalled();
      expect(aoMudar).not.toHaveBeenCalled();
      // Sem form, o campo não tem formulário associado a enviar.
      expect(campo.form).toBeNull();
    });

    it('continua sendo o mesmo elemento depois de várias mudanças', () => {
      const { elemento } = montar();
      const campoAntes = elemento.querySelector('#campo-busca');
      campoAntes.value = 'a';
      campoAntes.dispatchEvent(new Event('input', { bubbles: true }));
      const select = elemento.querySelector('#filtro-status');
      select.value = 'Aberto';
      select.dispatchEvent(new Event('change', { bubbles: true }));
      campoAntes.value = 'ab';
      campoAntes.dispatchEvent(new Event('input', { bubbles: true }));
      const campoDepois = elemento.querySelector('#campo-busca');
      expect(campoDepois).toBe(campoAntes);
      expect(campoDepois.value).toBe('ab');
    });
  });
});
