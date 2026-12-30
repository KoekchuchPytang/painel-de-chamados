import { describe, expect, it, vi } from 'vitest';
import { CHAVE_TEMA, criarPreferenciaTema } from './tema';

/** Armazenamento em memória no formato de localStorage (getItem e setItem). */
function criarArmazenamento(inicial: Record<string, string> = {}) {
  const dados = new Map(Object.entries(inicial));
  return {
    getItem: (chave: string) => dados.get(chave) ?? null,
    setItem: (chave: string, valor: string) => {
      dados.set(chave, valor);
    },
  };
}

/** Elemento falso que só registra os atributos aplicados. */
function criarElemento() {
  const atributos = new Map<string, string>();
  return {
    setAttribute: (nome: string, valor: string) => {
      atributos.set(nome, valor);
    },
    obter: (nome: string) => atributos.get(nome),
  };
}

describe('preferência de tema', () => {
  it('sem escolha guardada, segue o sistema e não aplica data-tema', () => {
    const elemento = criarElemento();
    const escuro = criarPreferenciaTema(
      criarArmazenamento(),
      elemento,
      () => true,
    );
    const claro = criarPreferenciaTema(
      criarArmazenamento(),
      elemento,
      () => false,
    );

    expect(escuro.obterTema()).toBe('escuro');
    expect(claro.obterTema()).toBe('claro');
    expect(elemento.obter('data-tema')).toBeUndefined();
  });

  it('a escolha guardada vence o sistema e é aplicada no elemento', () => {
    const elemento = criarElemento();
    const preferencia = criarPreferenciaTema(
      criarArmazenamento({ [CHAVE_TEMA]: 'claro' }),
      elemento,
      () => true, // o sistema prefere escuro, mas a pessoa escolheu claro
    );

    expect(preferencia.obterTema()).toBe('claro');
    expect(elemento.obter('data-tema')).toBe('claro');
  });

  it('valor guardado inválido é ignorado', () => {
    const elemento = criarElemento();
    const preferencia = criarPreferenciaTema(
      criarArmazenamento({ [CHAVE_TEMA]: 'azul' }),
      elemento,
      () => false,
    );

    expect(preferencia.obterTema()).toBe('claro');
    expect(elemento.obter('data-tema')).toBeUndefined();
  });

  it('erro ao ler o armazenamento é tratado como sem escolha', () => {
    const armazenamento = {
      getItem: () => {
        throw new Error('falha de leitura simulada');
      },
      setItem: () => {},
    };
    const preferencia = criarPreferenciaTema(
      armazenamento,
      criarElemento(),
      () => true,
    );

    expect(preferencia.obterTema()).toBe('escuro');
  });

  it('alternar troca o tema, grava a escolha, aplica no elemento e avisa o ouvinte', () => {
    const armazenamento = criarArmazenamento();
    const elemento = criarElemento();
    const preferencia = criarPreferenciaTema(
      armazenamento,
      elemento,
      () => false,
    );
    const ouvinte = vi.fn();
    preferencia.aoMudar(ouvinte);

    preferencia.alternar();

    expect(preferencia.obterTema()).toBe('escuro');
    expect(armazenamento.getItem(CHAVE_TEMA)).toBe('escuro');
    expect(elemento.obter('data-tema')).toBe('escuro');
    expect(ouvinte).toHaveBeenCalledTimes(1);
  });

  it('alternar parte do tema do sistema quando ainda não há escolha', () => {
    const preferencia = criarPreferenciaTema(
      criarArmazenamento(),
      criarElemento(),
      () => true, // sistema escuro: o primeiro clique deve ir para claro
    );

    preferencia.alternar();

    expect(preferencia.obterTema()).toBe('claro');
  });

  it('ouvinte cancelado não é mais avisado', () => {
    const preferencia = criarPreferenciaTema(
      criarArmazenamento(),
      criarElemento(),
      () => false,
    );
    const ouvinte = vi.fn();
    const cancelar = preferencia.aoMudar(ouvinte);
    cancelar();

    preferencia.alternar();

    expect(ouvinte).not.toHaveBeenCalled();
  });

  it('falha ao gravar não impede a troca', () => {
    const armazenamento = {
      getItem: () => null,
      setItem: () => {
        throw new Error('cota excedida');
      },
    };
    const preferencia = criarPreferenciaTema(
      armazenamento,
      criarElemento(),
      () => false,
    );

    preferencia.alternar();

    expect(preferencia.obterTema()).toBe('escuro');
  });
});
