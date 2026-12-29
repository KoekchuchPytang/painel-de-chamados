import { describe, it, expect } from 'vitest';
import type { Chamado } from '../domain/modelo-chamado';
import {
  CHAVE_CHAMADOS,
  criarRepositorioChamadosLocalStorage,
} from './repositorio-chamados-local-storage';

// Armazenamento em memória com a mesma interface do localStorage (sem mocks).
// `falharAoGravar` faz o setItem lançar erro, como numa cota excedida.
function criarArmazenamentoEmMemoria(inicial: Record<string, string> = {}) {
  const dados = new Map(Object.entries(inicial));
  return {
    falharAoGravar: false,
    getItem(chave: string): string | null {
      return dados.has(chave) ? (dados.get(chave) as string) : null;
    },
    setItem(chave: string, valor: unknown): void {
      if (this.falharAoGravar) {
        throw new Error('cota excedida');
      }
      dados.set(chave, String(valor));
    },
    removeItem(chave: string): void {
      dados.delete(chave);
    },
    temChave(chave: string): boolean {
      return dados.has(chave);
    },
  };
}

function dadosDeChamado(
  sobrescritas: Record<string, unknown> = {},
): Omit<Chamado, 'id'> {
  // O cast permite sobrescrever campos com valores fora do tipo, de propósito.

  return {
    titulo: 'Impressora sem toner',
    descricao: 'A impressora do 2º andar parou de imprimir.',
    categoria: 'Hardware',
    prioridade: 'Alta',
    status: 'Aberto',
    solicitante: 'Ana',
    responsavel: null,
    dataCriacao: new Date('2024-05-10T14:30:00.000Z'),
    dataAtualizacao: new Date('2024-05-10T14:30:00.000Z'),
    comentarios: [
      {
        autor: 'Bruno',
        texto: 'Vou verificar.',
        data: new Date('2024-05-10T15:00:00.000Z'),
      },
    ],
    ...sobrescritas,
  } as Omit<Chamado, 'id'>;
}

describe('CHAVE_CHAMADOS', () => {
  it('é uma chave de texto não vazia', () => {
    expect(typeof CHAVE_CHAMADOS).toBe('string');
    expect(CHAVE_CHAMADOS.length).toBeGreaterThan(0);
  });
});

describe('criarRepositorioChamadosLocalStorage', () => {
  it('expõe as quatro operações do contrato', () => {
    const repositorio = criarRepositorioChamadosLocalStorage(
      criarArmazenamentoEmMemoria(),
    );

    expect(typeof repositorio.listarTodos).toBe('function');
    expect(typeof repositorio.buscarPorId).toBe('function');
    expect(typeof repositorio.salvar).toBe('function');
    expect(typeof repositorio.atualizar).toBe('function');
  });

  describe('listarTodos', () => {
    it('devolve lista vazia e não cria a chave quando ela está ausente', () => {
      const armazenamento = criarArmazenamentoEmMemoria();
      const repositorio = criarRepositorioChamadosLocalStorage(armazenamento);

      expect(repositorio.listarTodos()).toEqual([]);
      expect(armazenamento.temChave(CHAVE_CHAMADOS)).toBe(false);
    });

    it('lança erro de corrupção para conteúdo não JSON e não altera o conteúdo', () => {
      const conteudo = '{isto não é json';
      const armazenamento = criarArmazenamentoEmMemoria({
        [CHAVE_CHAMADOS]: conteudo,
      });
      const repositorio = criarRepositorioChamadosLocalStorage(armazenamento);

      expect(() => repositorio.listarTodos()).toThrow(/corrompidos/);
      expect(armazenamento.getItem(CHAVE_CHAMADOS)).toBe(conteudo);
    });

    it('lança erro de corrupção para JSON que não é uma lista', () => {
      const conteudo = '{"id":"1"}';
      const armazenamento = criarArmazenamentoEmMemoria({
        [CHAVE_CHAMADOS]: conteudo,
      });
      const repositorio = criarRepositorioChamadosLocalStorage(armazenamento);

      expect(() => repositorio.listarTodos()).toThrow(/corrompidos/);
      expect(armazenamento.getItem(CHAVE_CHAMADOS)).toBe(conteudo);
    });

    it('devolve os Chamados salvos, com as datas como Date', () => {
      const repositorio = criarRepositorioChamadosLocalStorage(
        criarArmazenamentoEmMemoria(),
      );
      const salvo = repositorio.salvar(dadosDeChamado());

      const [lido] = repositorio.listarTodos();

      expect(lido).toEqual(salvo);
      expect(lido.dataCriacao).toBeInstanceOf(Date);
      expect(lido.comentarios[0].data).toBeInstanceOf(Date);
    });
  });

  describe('buscarPorId', () => {
    it('devolve o Chamado com o id informado', () => {
      const repositorio = criarRepositorioChamadosLocalStorage(
        criarArmazenamentoEmMemoria(),
      );
      repositorio.salvar(dadosDeChamado({ titulo: 'Outro' }));
      const salvo = repositorio.salvar(dadosDeChamado());

      expect(repositorio.buscarPorId(salvo.id!)).toEqual(salvo);
    });

    it('devolve null para id inexistente', () => {
      const repositorio = criarRepositorioChamadosLocalStorage(
        criarArmazenamentoEmMemoria(),
      );
      repositorio.salvar(dadosDeChamado());

      expect(repositorio.buscarPorId('nao-existe')).toBeNull();
    });
  });

  describe('salvar', () => {
    it('atribui um id novo, grava e devolve o Chamado completo', () => {
      const armazenamento = criarArmazenamentoEmMemoria();
      const repositorio = criarRepositorioChamadosLocalStorage(armazenamento);

      const salvo = repositorio.salvar(dadosDeChamado());

      expect(typeof salvo.id).toBe('string');
      expect(salvo.id!.length).toBeGreaterThan(0);
      expect(salvo).toEqual({ ...dadosDeChamado(), id: salvo.id });
      expect(repositorio.listarTodos()).toEqual([salvo]);
    });

    it('grava as datas em ISO 8601', () => {
      const armazenamento = criarArmazenamentoEmMemoria();
      const repositorio = criarRepositorioChamadosLocalStorage(armazenamento);

      repositorio.salvar(dadosDeChamado());

      const [bruto] = JSON.parse(
        armazenamento.getItem(CHAVE_CHAMADOS) as string,
      );
      expect(bruto.dataCriacao).toBe('2024-05-10T14:30:00.000Z');
      expect(bruto.comentarios[0].data).toBe('2024-05-10T15:00:00.000Z');
    });

    it('atribui ids diferentes a Chamados diferentes', () => {
      const repositorio = criarRepositorioChamadosLocalStorage(
        criarArmazenamentoEmMemoria(),
      );

      const primeiro = repositorio.salvar(dadosDeChamado());
      const segundo = repositorio.salvar(dadosDeChamado());

      expect(primeiro.id).not.toBe(segundo.id);
    });

    it('preserva o conteúdo anterior quando setItem lança erro', () => {
      const armazenamento = criarArmazenamentoEmMemoria();
      const repositorio = criarRepositorioChamadosLocalStorage(armazenamento);
      repositorio.salvar(dadosDeChamado());
      const antes = armazenamento.getItem(CHAVE_CHAMADOS);

      armazenamento.falharAoGravar = true;

      expect(() => repositorio.salvar(dadosDeChamado())).toThrow(
        /Não foi possível gravar/,
      );
      expect(armazenamento.getItem(CHAVE_CHAMADOS)).toBe(antes);
    });
  });

  describe('atualizar', () => {
    it('substitui o Chamado armazenado e devolve o atualizado', () => {
      const repositorio = criarRepositorioChamadosLocalStorage(
        criarArmazenamentoEmMemoria(),
      );
      const outro = repositorio.salvar(dadosDeChamado({ titulo: 'Outro' }));
      const salvo = repositorio.salvar(dadosDeChamado());
      const alterado = {
        ...salvo,
        status: 'Em andamento' as const,
        responsavel: 'Bruno',
      };

      const resultado = repositorio.atualizar(alterado);

      expect(resultado).toEqual(alterado);
      expect(repositorio.buscarPorId(salvo.id!)).toEqual(alterado);
      expect(repositorio.buscarPorId(outro.id!)).toEqual(outro);
    });

    it('lança erro para id inexistente e preserva a coleção', () => {
      const armazenamento = criarArmazenamentoEmMemoria();
      const repositorio = criarRepositorioChamadosLocalStorage(armazenamento);
      repositorio.salvar(dadosDeChamado());
      const antes = armazenamento.getItem(CHAVE_CHAMADOS);

      expect(() =>
        repositorio.atualizar({ ...dadosDeChamado(), id: 'nao-existe' }),
      ).toThrow('Chamado não encontrado');
      expect(armazenamento.getItem(CHAVE_CHAMADOS)).toBe(antes);
    });

    it('preserva o conteúdo anterior quando setItem lança erro', () => {
      const armazenamento = criarArmazenamentoEmMemoria();
      const repositorio = criarRepositorioChamadosLocalStorage(armazenamento);
      const salvo = repositorio.salvar(dadosDeChamado());
      const antes = armazenamento.getItem(CHAVE_CHAMADOS);

      armazenamento.falharAoGravar = true;

      expect(() =>
        repositorio.atualizar({
          ...salvo,
          status: 'Concluído' as unknown as Chamado['status'],
        }),
      ).toThrow(/Não foi possível gravar/);
      expect(armazenamento.getItem(CHAVE_CHAMADOS)).toBe(antes);
    });
  });
});
