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
  document.documentElement.removeAttribute('data-tema');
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

  it('o botão de modo escuro alterna o tema, aplica data-tema e guarda a escolha', async () => {
    const { armazenamentoTema } = renderizarApp();
    const botao = screen.getByRole('button', { name: 'Modo escuro' });
    // Sistema claro e sem escolha: o modo escuro começa desligado.
    expect(botao.getAttribute('aria-pressed')).toBe('false');

    await userEvent.setup().click(botao);

    expect(botao.getAttribute('aria-pressed')).toBe('true');
    expect(document.documentElement.getAttribute('data-tema')).toBe('escuro');
    expect(armazenamentoTema.getItem('painel-de-chamados:tema')).toBe('escuro');
  });

  it('sem escolha, o botão reflete o tema escuro do sistema', () => {
    renderizarApp({ sistemaEscuro: true });

    const botao = screen.getByRole('button', { name: 'Modo escuro' });
    expect(botao.getAttribute('aria-pressed')).toBe('true');
  });
});
