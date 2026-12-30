import { describe, expect, it } from 'vitest';
import { gerarCsv, nomeArquivoCsv } from './gerar-csv';
import { criarChamadoDeTeste } from '../testes/auxiliares.js';

const CABECALHO =
  'ID,Título,Descrição,Categoria,Status,Prioridade,Solicitante,Responsável,Criado em,Atualizado em,Comentários';

// Devolve as linhas do CSV (separador \r\n).
function linhas(csv: string): string[] {
  return csv.split('\r\n');
}

describe('gerarCsv', () => {
  it('lista vazia gera só o cabeçalho', () => {
    expect(gerarCsv([])).toBe(CABECALHO);
  });

  it('gera uma linha por chamado, com os valores nas colunas certas', () => {
    const chamado = criarChamadoDeTeste({
      id: 'c1',
      titulo: 'Sem rede',
      descricao: 'Cabo solto',
      responsavel: 'Carlos',
      dataCriacao: new Date('2025-03-19T12:00:00Z'),
      dataAtualizacao: new Date('2025-03-20T08:30:00Z'),
      comentarios: [{ autor: 'Carlos', texto: 'Vou ver', data: new Date() }],
    });
    const [cabecalho, linha] = linhas(gerarCsv([chamado]));
    expect(cabecalho).toBe(CABECALHO);
    expect(linha).toBe(
      [
        'c1',
        'Sem rede',
        'Cabo solto',
        chamado.categoria,
        chamado.status,
        chamado.prioridade,
        chamado.solicitante,
        'Carlos',
        '2025-03-19T12:00:00.000Z',
        '2025-03-20T08:30:00.000Z',
        '1',
      ].join(','),
    );
  });

  it('mantém a ordem da lista recebida', () => {
    const csv = gerarCsv([
      criarChamadoDeTeste({ id: 'b' }),
      criarChamadoDeTeste({ id: 'a' }),
      criarChamadoDeTeste({ id: 'c' }),
    ]);
    const ids = linhas(csv)
      .slice(1)
      .map((linha) => linha.split(',')[0]);
    expect(ids).toEqual(['b', 'a', 'c']);
  });

  it('responsável vazio vira célula vazia', () => {
    const csv = gerarCsv([criarChamadoDeTeste({ responsavel: null })]);
    expect(linhas(csv)[1].split(',')[7]).toBe('');
  });

  describe('escape', () => {
    it('texto com vírgula vai entre aspas', () => {
      const csv = gerarCsv([criarChamadoDeTeste({ titulo: 'Olá, mundo' })]);
      expect(linhas(csv)[1]).toContain(',"Olá, mundo",');
    });

    it('aspas duplas são dobradas e o texto vai entre aspas', () => {
      const csv = gerarCsv([criarChamadoDeTeste({ titulo: 'Tela "azul"' })]);
      expect(linhas(csv)[1]).toContain(',"Tela ""azul""",');
    });

    it.each([
      ['\n', 'linha1\nlinha2'],
      ['\r\n', 'linha1\r\nlinha2'],
    ])('quebra de linha %j dentro do texto fica entre aspas', (_, texto) => {
      const csv = gerarCsv([criarChamadoDeTeste({ descricao: texto })]);
      expect(csv).toContain(`,"${texto}",`);
    });
  });

  describe('proteção contra fórmulas', () => {
    it.each([
      ['=', '=SOMA(A1)'],
      ['+', '+55 11 99999'],
      ['-', '-2+3'],
      ['@', '@usuario'],
      ['tab', '\tcmd'],
      ['\\r', '\rcmd'],
      ['espaços antes de =', '  =1+1'],
    ])('texto que começa com %s ganha apóstrofo', (_, texto) => {
      const csv = gerarCsv([criarChamadoDeTeste({ titulo: texto })]);
      expect(csv).toContain(`'${texto}`);
    });

    it('texto comum não ganha apóstrofo', () => {
      const csv = gerarCsv([criarChamadoDeTeste({ titulo: 'Sem acesso' })]);
      expect(csv).not.toContain("'");
    });

    it('= no meio do texto não ganha apóstrofo', () => {
      const csv = gerarCsv([criarChamadoDeTeste({ titulo: 'a=b' })]);
      expect(csv).not.toContain("'");
    });

    it('o apóstrofo vem antes do escape: fica dentro das aspas', () => {
      const csv = gerarCsv([criarChamadoDeTeste({ titulo: '=A1,"x"' })]);
      expect(linhas(csv)[1]).toContain(`,"'=A1,""x""",`);
    });
  });
});

describe('nomeArquivoCsv', () => {
  it('usa a data no nome do arquivo', () => {
    expect(nomeArquivoCsv(new Date('2025-03-20T12:00:00Z'))).toBe(
      'chamados-2025-03-20.csv',
    );
  });
});
