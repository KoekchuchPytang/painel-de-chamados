// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { criarPaginaDetalhe } from './pagina-detalhe.js';
import { criarRepositorioChamadosLocalStorage } from '../services/repositorio-chamados-local-storage.js';
import { criarSessao } from '../session/sessao.js';
import {
  criarArmazenamentoEmMemoria,
  criarChamadoDeTeste,
} from '../testes/auxiliares.js';
import { Status } from '../domain/constantes.js';

const DATA_FIXA = new Date('2025-03-11T15:30:00Z');

/** Repositório e sessão reais sobre armazenamento em memória. */
function montarCenario() {
  const repositorio = criarRepositorioChamadosLocalStorage(
    criarArmazenamentoEmMemoria(),
  );
  const sessao = criarSessao(criarArmazenamentoEmMemoria());
  return { repositorio, sessao, obterDataAtual: () => DATA_FIXA };
}

/** Salva um chamado e abre a página de detalhe dele. */
function abrirPagina(dependencias, dadosChamado = {}) {
  const salvo = dependencias.repositorio.salvar(
    criarChamadoDeTeste(dadosChamado),
  );
  const { elemento } = criarPaginaDetalhe(dependencias, salvo.id);
  return { elemento, id: salvo.id };
}

/** Digita no campo e envia o formulário. */
function comentar(elemento, texto) {
  elemento.querySelector('textarea').value = texto;
  elemento
    .querySelector('form')
    .dispatchEvent(new Event('submit', { cancelable: true }));
}

describe('comentários na página de detalhe', () => {
  it('lista os comentários em ordem, com autor, data e texto', () => {
    const dependencias = montarCenario();
    const { elemento } = abrirPagina(dependencias, {
      comentarios: [
        {
          autor: 'Ana',
          texto: 'Primeiro',
          data: new Date('2025-03-10T12:00:00Z'),
        },
        {
          autor: 'Carlos',
          texto: '<b>Segundo</b>',
          data: new Date('2025-03-10T13:00:00Z'),
        },
      ],
    });

    const itens = [...elemento.querySelectorAll('.comentario')];
    expect(itens).toHaveLength(2);
    expect(itens[0].textContent).toContain('Ana');
    expect(itens[0].textContent).toContain('Primeiro');
    expect(
      itens[0].querySelector('[data-campo="comentario-data"]').textContent,
    ).toMatch(/^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/);
    // Texto de usuário entra como texto, não como HTML.
    expect(
      itens[1].querySelector('[data-campo="comentario-texto"]').textContent,
    ).toBe('<b>Segundo</b>');
    expect(itens[1].querySelector('b')).toBeNull();
  });

  it('mostra "Nenhum comentário ainda." quando não há comentários', () => {
    const { elemento } = abrirPagina(montarCenario(), { comentarios: [] });

    expect(elemento.querySelector('.lista-comentarios').textContent).toContain(
      'Nenhum comentário ainda.',
    );
    expect(elemento.querySelector('.comentario')).toBeNull();
  });

  it('envia o comentário com o usuário atual, grava e atualiza a tela', () => {
    const dependencias = montarCenario();
    dependencias.sessao.selecionarUsuario('Ana');
    const { elemento, id } = abrirPagina(dependencias, { comentarios: [] });

    comentar(elemento, '  Ainda sem toner.  ');

    const gravado = dependencias.repositorio.buscarPorId(id);
    expect(gravado.comentarios).toHaveLength(1);
    expect(gravado.comentarios[0].autor).toBe('Ana');
    expect(gravado.comentarios[0].texto).toBe('Ainda sem toner.');
    expect(elemento.querySelector('.comentario').textContent).toContain(
      'Ainda sem toner.',
    );
    expect(
      elemento.querySelector('.lista-comentarios').textContent,
    ).not.toContain('Nenhum comentário ainda.');
    // O formulário volta vazio.
    expect(elemento.querySelector('textarea').value).toBe('');
  });

  it('mostra o motivo quando o domínio recusa e mantém o texto', () => {
    const dependencias = montarCenario();
    const { elemento, id } = abrirPagina(dependencias);

    comentar(elemento, '   ');

    expect(elemento.querySelector('[role="alert"]').textContent).toBe(
      'O comentário não pode ficar vazio.',
    );
    expect(dependencias.repositorio.buscarPorId(id).comentarios).toHaveLength(
      0,
    );
    expect(elemento.querySelector('textarea').value).toBe('   ');
  });

  it('mantém o texto digitado quando a gravação falha', () => {
    const dependencias = montarCenario();
    const { elemento } = abrirPagina(dependencias);
    dependencias.repositorio.atualizar = () => {
      throw new Error('falha de gravação');
    };

    comentar(elemento, 'Meu comentário');

    expect(elemento.querySelector('[role="alert"]').textContent).toMatch(
      /Não foi possível gravar/,
    );
    expect(elemento.querySelector('textarea').value).toBe('Meu comentário');
  });

  it('esconde o formulário quando o chamado está Fechado', () => {
    const { elemento } = abrirPagina(montarCenario(), {
      status: Status.FECHADO,
      responsavel: 'Diego',
    });

    expect(elemento.querySelector('form')).toBeNull();
    expect(elemento.querySelector('textarea')).toBeNull();
  });

  it('permite resolver o chamado depois de comentar', () => {
    const dependencias = montarCenario();
    dependencias.sessao.selecionarUsuario('Carlos');
    const { elemento, id } = abrirPagina(dependencias, {
      status: Status.EM_ANDAMENTO,
      responsavel: 'Carlos',
      comentarios: [],
    });
    const avancar = () =>
      elemento.querySelector('[data-acao="avancar"]').click();

    // Sem comentário, a página mostra a recusa do domínio.
    avancar();
    expect(elemento.querySelector('[role="alert"]').textContent).toMatch(
      /ao menos um comentário/,
    );

    comentar(elemento, 'Toner trocado.');
    avancar();

    expect(dependencias.repositorio.buscarPorId(id).status).toBe(
      Status.RESOLVIDO,
    );
  });
});
