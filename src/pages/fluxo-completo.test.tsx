// @vitest-environment jsdom
// Fluxo completo de um chamado, passando pelas telas como a pessoa usaria.
import { act, cleanup, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { renderizarApp } from '../testes/renderizar-app';

afterEach(() => {
  cleanup();
  window.location.hash = '';
});

describe('fluxo completo', () => {
  it('Ana cria, Carlos assume, comenta, resolve e fecha', async () => {
    const usuario = userEvent.setup();
    const { sessao, repositorio } = renderizarApp({ hash: '#/novo' });

    // Ana cria o chamado.
    act(() => sessao.selecionarUsuario('Ana'));
    await usuario.type(screen.getByLabelText('Título'), 'Impressora travada');
    await usuario.type(screen.getByLabelText('Descrição'), 'Papel preso.');
    await usuario.selectOptions(screen.getByLabelText('Categoria'), 'Hardware');
    await usuario.selectOptions(screen.getByLabelText('Prioridade'), 'Alta');
    await usuario.click(screen.getByRole('button', { name: 'Criar chamado' }));
    await screen.findByRole('heading', { name: 'Impressora travada' });
    expect(screen.queryByRole('button', { name: 'Assumir' })).toBeNull();

    // Carlos assume, comenta, resolve e fecha.
    act(() => sessao.selecionarUsuario('Carlos'));
    await usuario.click(screen.getByRole('button', { name: 'Assumir' }));
    await usuario.type(screen.getByLabelText('Comentário'), 'Papel retirado.');
    await usuario.click(screen.getByRole('button', { name: 'Comentar' }));
    await usuario.click(screen.getByRole('button', { name: 'Avançar status' }));
    await usuario.click(screen.getByRole('button', { name: 'Fechar' }));

    // Chamado Fechado: sem ações e sem formulário de comentário.
    // Só a área principal: o botão de tema do cabeçalho não conta.
    expect(within(screen.getByRole('main')).queryByRole('button')).toBeNull();
    expect(screen.queryByLabelText('Comentário')).toBeNull();
    const salvo = repositorio.listarTodos()[0];
    expect(salvo.status).toBe('Fechado');
    expect(salvo.solicitante).toBe('Ana');
    expect(salvo.responsavel).toBe('Carlos');
    expect(salvo.comentarios).toHaveLength(1);
  });
});
