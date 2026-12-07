// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { criarChamadoDeTeste } from '../testes/auxiliares.js';
import { criarDetalheChamado } from './detalhe-chamado.js';
import { formatarDataHora } from './formatacao.js';

// Busca o elemento de um campo do detalhe pelo atributo data-campo.
function campo(detalhe, nome) {
  return detalhe.querySelector(`[data-campo="${nome}"]`);
}

// Cargas que seriam perigosas se interpretadas como HTML.
const CARGAS = [
  ['tag b', '<b>x</b>'],
  ['tag script', '<script>alert(1)</script>'],
  ['img com onerror', '<img src=x onerror=alert(1)>'],
  ['entidade escapada', '&lt;i&gt;'],
  ['tag i', '<i>x</i>'],
];

// Datas inválidas: nenhuma é um objeto Date com tempo válido.
const DATAS_INVALIDAS = [
  ['Date inválida', new Date('x')],
  ['undefined', undefined],
  ['null', null],
  ['texto ISO', '2024-01-01'],
  ['número', 42],
];

describe('criarDetalheChamado: campos exibidos', () => {
  const chamado = criarChamadoDeTeste({
    titulo: 'Impressora parada',
    descricao: 'Não imprime.',
    categoria: 'Hardware',
    prioridade: 'Alta',
    status: 'Em andamento',
    solicitante: 'Ana',
    responsavel: 'Bruno',
    dataCriacao: new Date('2025-03-10T12:00:00Z'),
    dataAtualizacao: new Date('2025-03-11T15:30:00Z'),
  });
  const detalhe = criarDetalheChamado(chamado);

  it('é um <article class="detalhe-chamado">', () => {
    expect(detalhe.tagName).toBe('ARTICLE');
    expect(detalhe.classList.contains('detalhe-chamado')).toBe(true);
  });

  it('mostra o título em um <h2>', () => {
    expect(detalhe.querySelector('h2').textContent).toBe('Impressora parada');
  });

  it.each([
    ['descricao', 'Não imprime.'],
    ['status', 'Em andamento'],
    ['prioridade', 'Alta'],
    ['categoria', 'Hardware'],
    ['solicitante', 'Ana'],
    ['responsavel', 'Bruno'],
  ])('mostra o campo %s com o valor %s', (nome, esperado) => {
    expect(campo(detalhe, nome).textContent).toBe(esperado);
  });

  it('mostra status e prioridade como badges', () => {
    expect(campo(detalhe, 'status').querySelector('.badge')).not.toBeNull();
    expect(campo(detalhe, 'prioridade').querySelector('.badge')).not.toBeNull();
  });

  it('mostra as datas de criação e atualização formatadas', () => {
    expect(campo(detalhe, 'dataCriacao').textContent).toBe(
      formatarDataHora(chamado.dataCriacao),
    );
    expect(campo(detalhe, 'dataAtualizacao').textContent).toBe(
      formatarDataHora(chamado.dataAtualizacao),
    );
    // As duas datas são diferentes, então os textos também precisam ser.
    expect(campo(detalhe, 'dataCriacao').textContent).not.toBe(
      campo(detalhe, 'dataAtualizacao').textContent,
    );
  });
});

describe('criarDetalheChamado: responsável', () => {
  it('mostra "Sem responsável" quando o responsável é null', () => {
    const detalhe = criarDetalheChamado(
      criarChamadoDeTeste({ responsavel: null }),
    );
    expect(campo(detalhe, 'responsavel').textContent).toBe('Sem responsável');
  });

  it('mostra o nome quando há responsável', () => {
    const detalhe = criarDetalheChamado(
      criarChamadoDeTeste({ responsavel: 'Bruno' }),
    );
    expect(campo(detalhe, 'responsavel').textContent).toBe('Bruno');
  });
});

describe('criarDetalheChamado: datas inválidas', () => {
  it.each(DATAS_INVALIDAS)(
    'data de criação inválida (%s) mostra "Data indisponível" e mantém os demais campos',
    (_nome, valor) => {
      const detalhe = criarDetalheChamado(
        criarChamadoDeTeste({ dataCriacao: valor, solicitante: 'Ana' }),
      );
      expect(campo(detalhe, 'dataCriacao').textContent).toBe(
        'Data indisponível',
      );
      expect(campo(detalhe, 'dataAtualizacao').textContent).not.toBe(
        'Data indisponível',
      );
      expect(campo(detalhe, 'solicitante').textContent).toBe('Ana');
    },
  );

  it.each(DATAS_INVALIDAS)(
    'data de atualização inválida (%s) mostra "Data indisponível" e mantém os demais campos',
    (_nome, valor) => {
      const detalhe = criarDetalheChamado(
        criarChamadoDeTeste({ dataAtualizacao: valor, solicitante: 'Ana' }),
      );
      expect(campo(detalhe, 'dataAtualizacao').textContent).toBe(
        'Data indisponível',
      );
      expect(campo(detalhe, 'dataCriacao').textContent).not.toBe(
        'Data indisponível',
      );
      expect(campo(detalhe, 'solicitante').textContent).toBe('Ana');
    },
  );
});

describe('criarDetalheChamado: texto literal (Property 5)', () => {
  it.each(CARGAS)('título com %s aparece como texto', (_nome, carga) => {
    const detalhe = criarDetalheChamado(criarChamadoDeTeste({ titulo: carga }));
    expect(detalhe.querySelector('h2').textContent).toBe(carga);
    expect(detalhe.querySelector('h2').children).toHaveLength(0);
  });

  it.each(CARGAS)('descrição com %s aparece como texto', (_nome, carga) => {
    const detalhe = criarDetalheChamado(
      criarChamadoDeTeste({ descricao: carga }),
    );
    const descricao = campo(detalhe, 'descricao');
    expect(descricao.textContent).toBe(carga);
    expect(descricao.children).toHaveLength(0);
    // Nenhum elemento perigoso pode ter sido criado em qualquer lugar.
    expect(detalhe.querySelector('b, script, img, i')).toBeNull();
  });

  it.each([
    ['LF', 'linha 1\nlinha 2'],
    ['várias linhas', 'a\n\nb\nc'],
    ['linha com tag', 'x\n<b>y</b>'],
  ])(
    'descrição multilinha (%s) mantém as quebras como texto literal',
    (_nome, texto) => {
      const descricao = campo(
        criarDetalheChamado(criarChamadoDeTeste({ descricao: texto })),
        'descricao',
      );
      expect(descricao.textContent).toBe(texto);
      // As quebras vêm do CSS, não de elementos <br>.
      expect(descricao.querySelector('br')).toBeNull();
    },
  );

  it('a descrição tem a classe texto-multilinha', () => {
    const descricao = campo(
      criarDetalheChamado(criarChamadoDeTeste()),
      'descricao',
    );
    expect(descricao.classList.contains('texto-multilinha')).toBe(true);
  });

  it.each(CARGAS)(
    'solicitante e responsável com %s aparecem como texto',
    (_nome, carga) => {
      const detalhe = criarDetalheChamado(
        criarChamadoDeTeste({ solicitante: carga, responsavel: carga }),
      );
      expect(campo(detalhe, 'solicitante').textContent).toBe(carga);
      expect(campo(detalhe, 'responsavel').textContent).toBe(carga);
      expect(detalhe.querySelector('b, script, img, i')).toBeNull();
    },
  );
});

describe('criarDetalheChamado: comentários', () => {
  it.each([
    ['lista vazia', [], 0],
    ['um comentário', [{ texto: 'a' }], 1],
    ['três comentários', [{ texto: 'a' }, { texto: 'b' }, { texto: 'c' }], 3],
    ['undefined', undefined, 0],
    ['null', null, 0],
    ['texto', 'abc', 0],
    ['número', 5, 0],
    ['objeto', { length: 4 }, 0],
  ])('com %s mostra "Comentários: %i"', (_nome, comentarios, esperado) => {
    const detalhe = criarDetalheChamado(criarChamadoDeTeste({ comentarios }));
    expect(campo(detalhe, 'comentarios').textContent).toBe(
      `Comentários: ${esperado}`,
    );
  });

  it('não tem campo nem botão para comentar', () => {
    const detalhe = criarDetalheChamado(criarChamadoDeTeste());
    expect(detalhe.querySelector('textarea, input, select, button')).toBeNull();
    expect(detalhe.querySelector('form')).toBeNull();
  });
});
