// @vitest-environment jsdom
// Testes da tela "Novo chamado": validação, foco, acessibilidade, falha ao salvar e navegação.
import { act, cleanup, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderizarApp } from '../testes/renderizar-app';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.location.hash = '';
});

type Campos = {
  titulo: string;
  descricao: string;
  categoria: string;
  prioridade: string;
};

const CAMPOS_VALIDOS: Campos = {
  titulo: 'Computador não liga',
  descricao: 'O computador da recepção não liga.',
  categoria: 'Hardware',
  prioridade: 'Média',
};

/** Preenche o formulário (campos vazios são ignorados) e clica em "Criar chamado". */
async function preencherEEnviar(campos: Partial<Campos>) {
  const usuario = userEvent.setup();
  if (campos.titulo) {
    await usuario.type(screen.getByLabelText('Título'), campos.titulo);
  }
  if (campos.descricao) {
    await usuario.type(screen.getByLabelText('Descrição'), campos.descricao);
  }
  if (campos.categoria) {
    await usuario.selectOptions(
      screen.getByLabelText('Categoria'),
      campos.categoria,
    );
  }
  if (campos.prioridade) {
    await usuario.selectOptions(
      screen.getByLabelText('Prioridade'),
      campos.prioridade,
    );
  }
  await usuario.click(screen.getByRole('button', { name: 'Criar chamado' }));
}

describe('tela Novo chamado', () => {
  it('envio vazio mostra um erro por campo e não salva', async () => {
    const { repositorio, container } = renderizarApp({ hash: '#/novo' });
    const salvar = vi.spyOn(repositorio, 'salvar');

    await preencherEEnviar({});

    expect(container.querySelectorAll('.erro-campo')).toHaveLength(4);
    expect(salvar).not.toHaveBeenCalled();
  });

  it.each([
    ['titulo', 'Título', { titulo: '' }],
    ['descricao', 'Descrição', { descricao: '' }],
    ['categoria', 'Categoria', { categoria: '' }],
    ['prioridade', 'Prioridade', { prioridade: '' }],
  ])(
    'campo %s inválido recebe aria-invalid, aria-describedby e o foco',
    async (campo, rotulo, invalido) => {
      renderizarApp({ hash: '#/novo' });

      await preencherEEnviar({ ...CAMPOS_VALIDOS, ...invalido });

      const elemento = screen.getByLabelText(rotulo);
      expect(elemento.getAttribute('aria-invalid')).toBe('true');
      expect(elemento.getAttribute('aria-describedby')).toBe(`erro-${campo}`);
      expect(document.getElementById(`erro-${campo}`)).not.toBeNull();
      expect(document.activeElement).toBe(elemento);
    },
  );

  it('título curto mostra a mensagem do domínio e não navega', async () => {
    renderizarApp({ hash: '#/novo' });

    await preencherEEnviar({ ...CAMPOS_VALIDOS, titulo: 'ab' });

    expect(
      screen.getByText('O título deve ter no mínimo 5 caracteres.'),
    ).toBeTruthy();
    expect(window.location.hash).toBe('#/novo');
  });

  it('falha ao salvar mantém o texto digitado, mostra o aviso e não navega', async () => {
    const { repositorio } = renderizarApp({ hash: '#/novo' });
    vi.spyOn(repositorio, 'salvar').mockImplementation(() => {
      throw new Error('falha de gravação simulada');
    });

    await preencherEEnviar(CAMPOS_VALIDOS);

    expect(
      screen.getByText('Não foi possível salvar o chamado. Tente novamente.'),
    ).toBeTruthy();
    expect((screen.getByLabelText('Título') as HTMLInputElement).value).toBe(
      CAMPOS_VALIDOS.titulo,
    );
    expect(
      (screen.getByLabelText('Descrição') as HTMLTextAreaElement).value,
    ).toBe(CAMPOS_VALIDOS.descricao);
    expect(window.location.hash).toBe('#/novo');
  });

  it('solicitante vem do usuário atual, é só texto e muda com ele', () => {
    const { sessao, container } = renderizarApp({ hash: '#/novo' });
    act(() => sessao.selecionarUsuario('Ana'));
    const texto = () => container.querySelector('#texto-solicitante');

    expect(texto()?.textContent).toBe('Ana');
    expect(screen.queryByLabelText('Solicitante')).toBeNull();

    act(() => sessao.selecionarUsuario('Beatriz'));

    expect(texto()?.textContent).toBe('Beatriz');
  });

  it('dados válidos salvam uma vez com o solicitante atual e abrem o detalhe', async () => {
    const { repositorio, sessao } = renderizarApp({ hash: '#/novo' });
    act(() => sessao.selecionarUsuario('Beatriz'));
    const salvar = vi.spyOn(repositorio, 'salvar');

    await preencherEEnviar(CAMPOS_VALIDOS);

    expect(salvar).toHaveBeenCalledTimes(1);
    expect(salvar.mock.calls[0][0].solicitante).toBe('Beatriz');
    const salvo = salvar.mock.results[0].value;
    expect(window.location.hash).toBe(`#/chamado/${salvo.id}`);
    expect(
      await screen.findByRole('heading', { name: CAMPOS_VALIDOS.titulo }),
    ).toBeTruthy();
  });
});
