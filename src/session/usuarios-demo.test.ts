import { describe, expect, it } from 'vitest';
import { Perfil } from '../domain/constantes.js';
import { LISTA_DE_USUARIOS } from './usuarios-demo.js';

describe('LISTA_DE_USUARIOS', () => {
  it('tem ao menos 2 Solicitantes', () => {
    const solicitantes = LISTA_DE_USUARIOS.filter(
      (u) => u.perfil === Perfil.SOLICITANTE,
    );
    expect(solicitantes.length).toBeGreaterThanOrEqual(2);
  });

  it('tem ao menos 2 Atendentes', () => {
    const atendentes = LISTA_DE_USUARIOS.filter(
      (u) => u.perfil === Perfil.ATENDENTE,
    );
    expect(atendentes.length).toBeGreaterThanOrEqual(2);
  });

  it('inclui Ana como Solicitante', () => {
    const ana = LISTA_DE_USUARIOS.find((u) => u.nome === 'Ana');
    expect(ana).toBeDefined();
    expect(ana.perfil).toBe(Perfil.SOLICITANTE);
  });

  it('inclui Carlos como Atendente', () => {
    const carlos = LISTA_DE_USUARIOS.find((u) => u.nome === 'Carlos');
    expect(carlos).toBeDefined();
    expect(carlos.perfil).toBe(Perfil.ATENDENTE);
  });

  it('tem nomes não vazios', () => {
    for (const usuario of LISTA_DE_USUARIOS) {
      expect(typeof usuario.nome).toBe('string');
      expect(usuario.nome.trim()).not.toBe('');
    }
  });

  it('tem nomes únicos', () => {
    const nomes = LISTA_DE_USUARIOS.map((u) => u.nome);
    expect(new Set(nomes).size).toBe(nomes.length);
  });

  it('usa somente perfis definidos em Perfil', () => {
    const perfisValidos = Object.values(Perfil);
    for (const usuario of LISTA_DE_USUARIOS) {
      expect(perfisValidos).toContain(usuario.perfil);
    }
  });

  it('está congelada, assim como cada usuário', () => {
    expect(Object.isFrozen(LISTA_DE_USUARIOS)).toBe(true);
    for (const usuario of LISTA_DE_USUARIOS) {
      expect(Object.isFrozen(usuario)).toBe(true);
    }
  });
});
