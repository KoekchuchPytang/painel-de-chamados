import { describe, it, expect } from 'vitest';
import {
  Perfil,
  Status,
  ORDEM_STATUS,
  CATEGORIAS,
  PRIORIDADES,
  Acao,
} from './constantes.js';

describe('constantes do domínio', () => {
  it('Perfil tem os valores esperados', () => {
    expect(Perfil).toEqual({
      SOLICITANTE: 'Solicitante',
      ATENDENTE: 'Atendente',
    });
  });

  it('Status tem os valores esperados', () => {
    expect(Status).toEqual({
      ABERTO: 'Aberto',
      EM_ANDAMENTO: 'Em andamento',
      RESOLVIDO: 'Resolvido',
      FECHADO: 'Fechado',
    });
  });

  it('Acao tem os valores esperados', () => {
    expect(Acao).toEqual({
      ASSUMIR: 'assumir',
      MUDAR_STATUS: 'mudarStatus',
      FECHAR: 'fechar',
    });
  });

  it('ORDEM_STATUS segue a ordem de avanço dos chamados', () => {
    expect(ORDEM_STATUS).toEqual([
      'Aberto',
      'Em andamento',
      'Resolvido',
      'Fechado',
    ]);
  });

  it('CATEGORIAS tem 5 valores, nesta ordem', () => {
    expect(CATEGORIAS).toHaveLength(5);
    expect(CATEGORIAS).toEqual([
      'Hardware',
      'Software',
      'Rede',
      'Acesso',
      'Outros',
    ]);
  });

  it('PRIORIDADES tem 4 valores, nesta ordem', () => {
    expect(PRIORIDADES).toHaveLength(4);
    expect(PRIORIDADES).toEqual(['Baixa', 'Média', 'Alta', 'Crítica']);
  });
});
