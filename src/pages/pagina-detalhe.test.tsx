// @vitest-environment jsdom
// Testes da tela de detalhe: leitura, botões por perfil, ações e gravação.
import { act, cleanup, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Status } from '../domain/constantes';
import type { Chamado } from '../domain/modelo-chamado';
import { criarChamadoDeTeste } from '../testes/auxiliares.js';
import { criarChamadoRecente, renderizarApp } from '../testes/renderizar-app';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.location.hash = '';
});

const COMENTARIO = {
  autor: 'Carlos',
  texto: 'Troquei a fonte.',
  data: new Date('2025-03-19T13:00:00Z'),
};

/** Abre o detalhe de um chamado já salvo, com o usuário informado. */
function abrirDetalhe(chamado: Chamado, nomeDoUsuario: string) {
  const app = renderizarApp({
    chamados: [chamado],
    hash: `#/chamado/${chamado.id}`,
  });
  act(() => app.sessao.selecionarUsuario(nomeDoUsuario));
  return app;
}

/** Nomes (em ordem) dos botões de ação de status (sem o botão "Comentar"). */
function nomesDosBotoes(): string[] {
  return Array.from(document.querySelectorAll('.acoes-status button')).map(
    (botao) => botao.textContent ?? '',
  );
}

/** Texto do status mostrado na tela. */
function statusExibido(): string {
  return document.querySelector('[data-campo="status"]')?.textContent ?? '';
}

describe('tela de detalhe', () => {
  it('id inexistente mostra "Chamado não encontrado." e nenhuma ação', () => {
    renderizarApp({ hash: '#/chamado/nao-existe' });

    expect(screen.getByText('Chamado não encontrado.')).toBeTruthy();
    // Só a área principal: o botão de tema do cabeçalho não conta.
    expect(within(screen.getByRole('main')).queryByRole('button')).toBeNull();
  });

  it('erro de leitura mostra o alerta e nenhum dado nem ação', () => {
    renderizarApp({ hash: '#/chamado/qualquer', falharLeitura: true });

    expect(screen.getByRole('alert').textContent).toBe(
      'Não foi possível carregar o chamado. Tente novamente.',
    );
    // Só a área principal: o botão de tema do cabeçalho não conta.
    expect(within(screen.getByRole('main')).queryByRole('button')).toBeNull();
  });

  it('mostra os dados do chamado e "Sem responsável"', () => {
    abrirDetalhe(criarChamadoRecente(), 'Ana');

    expect(
      screen.getByRole('heading', { name: 'Computador não liga' }),
    ).toBeTruthy();
    expect(screen.getByText('Sem responsável')).toBeTruthy();
    expect(screen.getByText('Hardware')).toBeTruthy();
  });

  it.each([
    [Status.ABERTO, ['Assumir']],
    [Status.EM_ANDAMENTO, ['Avançar status']],
    [Status.RESOLVIDO, ['Reabrir', 'Fechar']],
  ])('Atendente com chamado %s vê os botões %j', (status, botoes) => {
    abrirDetalhe(
      criarChamadoRecente({ status, responsavel: 'Carlos' }),
      'Carlos',
    );

    expect(nomesDosBotoes()).toEqual(botoes);
  });

  it.each([
    Status.ABERTO,
    Status.EM_ANDAMENTO,
    Status.RESOLVIDO,
    Status.FECHADO,
  ])('Solicitante não vê ações com chamado %s', (status) => {
    abrirDetalhe(criarChamadoRecente({ status }), 'Ana');

    expect(screen.queryByRole('button', { name: 'Assumir' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Avançar status' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Reabrir' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Fechar' })).toBeNull();
  });

  it('trocar de Ana para Carlos faz o botão aparecer sem recarregar', () => {
    const { sessao } = abrirDetalhe(criarChamadoRecente(), 'Ana');
    expect(screen.queryByRole('button', { name: 'Assumir' })).toBeNull();

    act(() => sessao.selecionarUsuario('Carlos'));

    expect(screen.getByRole('button', { name: 'Assumir' })).toBeTruthy();
  });

  it.each([
    ['Assumir', Status.ABERTO, Status.EM_ANDAMENTO],
    ['Avançar status', Status.EM_ANDAMENTO, Status.RESOLVIDO],
    ['Reabrir', Status.RESOLVIDO, Status.EM_ANDAMENTO],
    ['Fechar', Status.RESOLVIDO, Status.FECHADO],
  ])(
    'clicar em "%s" grava com repositorio.atualizar e mostra o novo status',
    async (botao, statusInicial, statusFinal) => {
      const chamado = criarChamadoRecente({
        status: statusInicial,
        comentarios: [COMENTARIO],
      });
      const { repositorio } = abrirDetalhe(chamado, 'Carlos');
      const atualizar = vi.spyOn(repositorio, 'atualizar');

      await userEvent
        .setup()
        .click(screen.getByRole('button', { name: botao }));

      expect(atualizar).toHaveBeenCalledTimes(1);
      expect(atualizar.mock.calls[0][0].status).toBe(statusFinal);
      expect(repositorio.buscarPorId('chamado-teste-1')?.status).toBe(
        statusFinal,
      );
      expect(statusExibido()).toBe(statusFinal);
    },
  );

  it('assumir define o usuário atual como responsável', async () => {
    const { repositorio } = abrirDetalhe(criarChamadoRecente(), 'Diego');

    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Assumir' }));

    expect(repositorio.buscarPorId('chamado-teste-1')?.responsavel).toBe(
      'Diego',
    );
  });

  it('resolver sem comentário é recusado com o motivo e não grava', async () => {
    const { repositorio } = abrirDetalhe(
      criarChamadoRecente({ status: Status.EM_ANDAMENTO }),
      'Carlos',
    );
    const atualizar = vi.spyOn(repositorio, 'atualizar');

    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Avançar status' }));

    expect(screen.getByRole('alert').textContent).toBe(
      'Para resolver o chamado, é necessário ao menos um comentário.',
    );
    expect(atualizar).not.toHaveBeenCalled();
  });

  it('resolver com comentário funciona e o motivo de recusa some', async () => {
    abrirDetalhe(
      criarChamadoRecente({
        status: Status.EM_ANDAMENTO,
        comentarios: [COMENTARIO],
      }),
      'Carlos',
    );

    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Avançar status' }));

    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('button', { name: 'Reabrir' })).toBeTruthy();
  });

  it('chamado Fechado não tem ações nem formulário de comentário', () => {
    abrirDetalhe(criarChamadoRecente({ status: Status.FECHADO }), 'Carlos');

    expect(nomesDosBotoes()).toEqual([]);
    expect(
      screen.getByText(
        'Um chamado Fechado é definitivo e não pode mais ser alterado.',
      ),
    ).toBeTruthy();
    expect(screen.queryByLabelText('Comentário')).toBeNull();
  });

  it('falha em atualizar mostra o aviso e mantém o status exibido', async () => {
    const { repositorio } = abrirDetalhe(criarChamadoRecente(), 'Carlos');
    vi.spyOn(repositorio, 'atualizar').mockImplementation(() => {
      throw new Error('falha de gravação simulada');
    });

    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Assumir' }));

    expect(screen.getByRole('alert').textContent).toBe(
      'Não foi possível gravar a alteração do chamado. Tente novamente.',
    );
    expect(statusExibido()).toBe(Status.ABERTO);
  });

  it.each([
    ['parado (atualizado em 10/03)', criarChamadoDeTeste(), true],
    ['recente (atualizado ontem)', criarChamadoRecente(), false],
  ])('aviso de parado: chamado %s', (_nome, chamado, deveAparecer) => {
    abrirDetalhe(chamado, 'Ana');

    expect(screen.queryByText('Parado há mais de 3 dias') !== null).toBe(
      deveAparecer,
    );
  });
});
