// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { criarChamadoRecente, renderizarApp } from '../testes/renderizar-app';
import { criarSessao } from '../session/sessao';

const MENSAGEM_SOLICITANTE =
  'Como Solicitante, você não pode assumir, mudar o status nem fechar chamados.';

afterEach(() => {
  cleanup();
  window.location.hash = '';
});

describe('casca', () => {
  it('trocar de usuário atualiza a tela e fica guardado na sessão', async () => {
    const { armazenamentoSessao } = renderizarApp({
      chamados: [criarChamadoRecente()],
    });
    // Começa como Solicitante, com a mensagem de aviso.
    expect(screen.getByText(MENSAGEM_SOLICITANTE)).toBeTruthy();

    await userEvent
      .setup()
      .selectOptions(screen.getByLabelText('Usuário'), 'Carlos');

    // A tela acompanhou: Carlos é Atendente, então a mensagem some.
    expect(screen.queryByText(MENSAGEM_SOLICITANTE)).toBeNull();
    // E a escolha persiste: uma nova sessão sobre o mesmo armazenamento lembra dela.
    expect(criarSessao(armazenamentoSessao).obterUsuarioAtual().nome).toBe(
      'Carlos',
    );
  });
});
