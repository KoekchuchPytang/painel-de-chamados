// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { criarFormularioNovoChamado } from './formulario-novo-chamado.js';
import { CATEGORIAS, PRIORIDADES } from '../domain/constantes.js';
import { validarChamado } from '../domain/validacao-chamado.js';
import { criarChamado } from '../domain/modelo-chamado.js';
import { criarSessao } from '../session/sessao.js';
import { criarArmazenamentoEmMemoria } from '../testes/auxiliares.js';

// criarChamado vira um espião que mantém o comportamento real por padrão.
// Nos testes de erros fora de campo, simulamos o retorno com mockReturnValueOnce.
vi.mock('../domain/modelo-chamado.js', async (importarOriginal) => {
  const original = await importarOriginal();
  return { ...original, criarChamado: vi.fn(original.criarChamado) };
});

// Data fixa: as funções que dependem de data recebem a data como parâmetro.
const DATA_FIXA = new Date('2025-03-10T12:00:00Z');

const MENSAGEM_FALHA = 'Não foi possível salvar o chamado. Tente novamente.';

/**
 * Monta o formulário com sessão real em memória e espiões nas dependências.
 * @param {{ aoCriar?: Function }} [opcoes]
 */
function montarFormulario({ aoCriar = vi.fn() } = {}) {
  const sessao = criarSessao(criarArmazenamentoEmMemoria());
  const obterDataAtual = vi.fn(() => DATA_FIXA);
  const formulario = criarFormularioNovoChamado({
    sessao,
    obterDataAtual,
    aoCriar,
  });
  return { sessao, obterDataAtual, aoCriar, ...formulario };
}

/** Preenche os quatro campos editáveis com dados válidos. */
function preencherValido(elemento, sobrescritas = {}) {
  const valores = {
    titulo: 'Impressora parada',
    descricao: 'A impressora do 2º andar não imprime.',
    categoria: 'Hardware',
    prioridade: 'Alta',
    ...sobrescritas,
  };
  elemento.querySelector('#campo-titulo').value = valores.titulo;
  elemento.querySelector('#campo-descricao').value = valores.descricao;
  elemento.querySelector('#campo-categoria').value = valores.categoria;
  elemento.querySelector('#campo-prioridade').value = valores.prioridade;
}

/** Dispara um submit cancelável e devolve o evento. */
function enviar(elemento) {
  const evento = new Event('submit', { cancelable: true, bubbles: true });
  elemento.dispatchEvent(evento);
  return evento;
}

/** Textos das opções de um select, na ordem. */
function valoresDasOpcoes(select) {
  return [...select.options].map((opcao) => opcao.value);
}

describe('criarFormularioNovoChamado - estrutura', () => {
  it('tem os 4 campos editáveis e o botão "Criar chamado"', () => {
    const { elemento } = montarFormulario();

    expect(elemento.querySelectorAll('input')).toHaveLength(1);
    expect(elemento.querySelectorAll('textarea')).toHaveLength(1);
    expect(elemento.querySelectorAll('select')).toHaveLength(2);
    const botao = elemento.querySelector('button[type="submit"]');
    expect(botao.textContent).toBe('Criar chamado');
  });

  it.each([
    ['campo-titulo', 'Título'],
    ['campo-descricao', 'Descrição'],
    ['campo-categoria', 'Categoria'],
    ['campo-prioridade', 'Prioridade'],
  ])('o campo %s tem label "%s" ligado por for/id', (id, texto) => {
    const { elemento } = montarFormulario();

    const label = elemento.querySelector(`label[for="${id}"]`);
    expect(label).not.toBeNull();
    expect(label.textContent).toBe(texto);
    expect(elemento.querySelector(`#${id}`)).not.toBeNull();
  });

  it.each([
    ['#campo-categoria', CATEGORIAS],
    ['#campo-prioridade', PRIORIDADES],
  ])(
    'o select %s lista as opções do domínio na ordem',
    (seletor, esperados) => {
      const { elemento } = montarFormulario();
      const select = elemento.querySelector(seletor);

      // A primeira opção é a inicial vazia; as demais seguem o domínio.
      expect(valoresDasOpcoes(select)).toEqual(['', ...esperados]);
    },
  );

  it.each([['#campo-categoria'], ['#campo-prioridade']])(
    'o select %s começa com a opção inicial vazia selecionada',
    (seletor) => {
      const { elemento } = montarFormulario();
      const select = elemento.querySelector(seletor);

      expect(select.value).toBe('');
      expect(select.selectedIndex).toBe(0);
    },
  );

  it('mostra o solicitante como texto, sem campo para digitar o nome', () => {
    const { elemento } = montarFormulario();

    expect(elemento.querySelector('#texto-solicitante').textContent).toBe(
      'Ana',
    );
    // Só existe 1 input (o título): nenhum campo de nome.
    expect(elemento.querySelector('input[name="solicitante"]')).toBeNull();
    expect(elemento.querySelectorAll('input')).toHaveLength(1);
  });

  it('o nome do solicitante acompanha a troca de usuário', () => {
    const { elemento, sessao } = montarFormulario();

    sessao.selecionarUsuario('Carlos');

    expect(elemento.querySelector('#texto-solicitante').textContent).toBe(
      'Carlos',
    );
  });

  it('destruir cancela a assinatura da sessão', () => {
    const { elemento, sessao, destruir } = montarFormulario();

    destruir();
    sessao.selecionarUsuario('Diego');

    expect(elemento.querySelector('#texto-solicitante').textContent).toBe(
      'Ana',
    );
  });

  it('o link Cancelar aponta para #/ e não cria nem lê data', () => {
    const { elemento, aoCriar, obterDataAtual } = montarFormulario();
    preencherValido(elemento);

    const link = elemento.querySelector('a');
    expect(link.textContent).toBe('Cancelar');
    expect(link.getAttribute('href')).toBe('#/');

    link.click();

    expect(aoCriar).not.toHaveBeenCalled();
    expect(obterDataAtual).not.toHaveBeenCalled();
  });
});

describe('criarFormularioNovoChamado - envio', () => {
  it('chama preventDefault no envio', () => {
    const { elemento } = montarFormulario();
    preencherValido(elemento);

    expect(enviar(elemento).defaultPrevented).toBe(true);
  });

  it('com dados válidos, chama aoCriar uma vez com o chamado montado', () => {
    const { elemento, aoCriar, sessao } = montarFormulario();
    sessao.selecionarUsuario('Beatriz');
    preencherValido(elemento);

    enviar(elemento);

    expect(aoCriar).toHaveBeenCalledTimes(1);
    const chamado = aoCriar.mock.calls[0][0];
    expect(chamado.titulo).toBe('Impressora parada');
    expect(chamado.categoria).toBe('Hardware');
    expect(chamado.prioridade).toBe('Alta');
    expect(chamado.solicitante).toBe('Beatriz');
    expect(chamado.status).toBe('Aberto');
  });

  it('usa a data fixa de obterDataAtual (lida uma vez) nas datas do chamado', () => {
    const { elemento, aoCriar, obterDataAtual } = montarFormulario();
    preencherValido(elemento);

    enviar(elemento);

    expect(obterDataAtual).toHaveBeenCalledTimes(1);
    const chamado = aoCriar.mock.calls[0][0];
    expect(chamado.dataCriacao.getTime()).toBe(DATA_FIXA.getTime());
    expect(chamado.dataAtualizacao.getTime()).toBe(DATA_FIXA.getTime());
  });

  it.each([
    ['título vazio', { titulo: '' }],
    ['descrição vazia', { descricao: '' }],
    ['categoria não escolhida', { categoria: '' }],
    ['prioridade não escolhida', { prioridade: '' }],
  ])('com %s, não chama aoCriar e mantém os valores', (_nome, invalido) => {
    const { elemento, aoCriar } = montarFormulario();
    const valores = {
      titulo: 'Impressora parada',
      descricao: 'Sem papel',
      categoria: 'Rede',
      prioridade: 'Baixa',
      ...invalido,
    };
    preencherValido(elemento, valores);

    enviar(elemento);

    expect(aoCriar).not.toHaveBeenCalled();
    expect(elemento.querySelector('#campo-titulo').value).toBe(valores.titulo);
    expect(elemento.querySelector('#campo-descricao').value).toBe(
      valores.descricao,
    );
    expect(elemento.querySelector('#campo-categoria').value).toBe(
      valores.categoria,
    );
    expect(elemento.querySelector('#campo-prioridade').value).toBe(
      valores.prioridade,
    );
  });

  it('sem falha, não mostra role="alert"', () => {
    const { elemento } = montarFormulario();
    preencherValido(elemento);

    enviar(elemento);

    expect(elemento.querySelector('[role="alert"]')).toBeNull();
  });

  it('se aoCriar lançar erro, mostra o alerta e mantém os valores', () => {
    const aoCriar = vi.fn(() => {
      throw new Error('armazenamento cheio');
    });
    const { elemento } = montarFormulario({ aoCriar });
    preencherValido(elemento, {
      titulo: 'Sem rede',
      descricao: 'Wi-Fi caiu',
      categoria: 'Rede',
      prioridade: 'Crítica',
    });

    enviar(elemento);

    const alerta = elemento.querySelector('[role="alert"]');
    expect(alerta).not.toBeNull();
    expect(alerta.textContent).toBe(MENSAGEM_FALHA);
    expect(elemento.querySelector('#campo-titulo').value).toBe('Sem rede');
    expect(elemento.querySelector('#campo-descricao').value).toBe('Wi-Fi caiu');
    expect(elemento.querySelector('#campo-categoria').value).toBe('Rede');
    expect(elemento.querySelector('#campo-prioridade').value).toBe('Crítica');
  });

  it('um novo envio com sucesso remove o alerta de falha anterior', () => {
    const aoCriar = vi
      .fn()
      .mockImplementationOnce(() => {
        throw new Error('falha');
      })
      .mockImplementation(() => {});
    const { elemento } = montarFormulario({ aoCriar });
    preencherValido(elemento);

    enviar(elemento);
    expect(elemento.querySelectorAll('[role="alert"]')).toHaveLength(1);

    enviar(elemento);
    expect(elemento.querySelector('[role="alert"]')).toBeNull();
    expect(aoCriar).toHaveBeenCalledTimes(2);
  });
});

// ---------------------------------------------------------------------------
// Property 13: erros de validação aparecem um por campo, com acessibilidade
// e sem perda de dados. Lista fixa de formulários inválidos (sem aleatoriedade).
// ---------------------------------------------------------------------------

const VALORES_VALIDOS = {
  titulo: 'Impressora parada',
  descricao: 'A impressora do 2º andar não imprime.',
  categoria: 'Hardware',
  prioridade: 'Alta',
};

const ORDEM_CAMPOS = ['titulo', 'descricao', 'categoria', 'prioridade'];

// [nome do caso, valores sobrescritos, campos inválidos na ordem do formulário]
const FORMULARIOS_INVALIDOS = [
  ['título vazio', { titulo: '' }, ['titulo']],
  ['descrição vazia', { descricao: '' }, ['descricao']],
  ['categoria vazia', { categoria: '' }, ['categoria']],
  ['prioridade vazia', { prioridade: '' }, ['prioridade']],
  ['título com 4 caracteres', { titulo: 'abcd' }, ['titulo']],
  [
    'todos os campos vazios',
    { titulo: '', descricao: '', categoria: '', prioridade: '' },
    ['titulo', 'descricao', 'categoria', 'prioridade'],
  ],
  [
    'categoria e prioridade vazias',
    { categoria: '', prioridade: '' },
    ['categoria', 'prioridade'],
  ],
  ['descrição só com espaços', { descricao: '   \n\t ' }, ['descricao']],
];

/** Monta o formulário dentro do documento (necessário para testar o foco) e envia. */
function montarEEnviarInvalido(sobrescritas) {
  const montado = montarFormulario();
  document.body.appendChild(montado.elemento);
  const valores = { ...VALORES_VALIDOS, ...sobrescritas };
  preencherValido(montado.elemento, valores);
  enviar(montado.elemento);
  return { ...montado, valores };
}

describe('criarFormularioNovoChamado - Property 13 (erros de validação)', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  // Pares fixos [caso, sobrescritas, campo] para cada campo inválido de cada caso.
  const PARES_CAMPO_INVALIDO = FORMULARIOS_INVALIDOS.flatMap(
    ([nome, sobrescritas, camposInvalidos]) =>
      camposInvalidos.map((campo) => [nome, sobrescritas, campo]),
  );

  // Pares fixos [caso, sobrescritas, campo, inválido?] para os quatro campos de cada caso.
  const PARES_TODOS_OS_CAMPOS = FORMULARIOS_INVALIDOS.flatMap(
    ([nome, sobrescritas, camposInvalidos]) =>
      ORDEM_CAMPOS.map((campo) => [
        nome,
        sobrescritas,
        campo,
        camposInvalidos.includes(campo),
      ]),
  );

  it.each(PARES_CAMPO_INVALIDO)(
    '%s: o campo %s tem exatamente uma mensagem igual à do domínio',
    (_nome, sobrescritas, campo) => {
      const { elemento, valores } = montarEEnviarInvalido(sobrescritas);
      const errosDoDominio = validarChamado({
        ...valores,
        solicitante: 'Ana',
      });

      const mensagens = elemento.querySelectorAll(`#erro-${campo}`);
      const esperada = errosDoDominio.find((e) => e.campo === campo);
      expect(mensagens).toHaveLength(1);
      expect(mensagens[0].textContent).toBe(esperada.mensagem);
    },
  );

  it.each(FORMULARIOS_INVALIDOS)(
    '%s: não há mensagens em campos válidos',
    (_nome, sobrescritas, camposInvalidos) => {
      const { elemento } = montarEEnviarInvalido(sobrescritas);

      expect(elemento.querySelectorAll('.erro-campo')).toHaveLength(
        camposInvalidos.length,
      );
    },
  );

  it.each(PARES_TODOS_OS_CAMPOS)(
    '%s: aria-invalid e aria-describedby do campo %s (inválido: %s)',
    (_nome, sobrescritas, campo, invalido) => {
      const { elemento } = montarEEnviarInvalido(sobrescritas);
      const input = elemento.querySelector(`#campo-${campo}`);

      if (invalido) {
        expect(input.getAttribute('aria-invalid')).toBe('true');
        expect(input.getAttribute('aria-describedby')).toBe(`erro-${campo}`);
      } else {
        expect(input.hasAttribute('aria-invalid')).toBe(false);
        expect(input.hasAttribute('aria-describedby')).toBe(false);
      }
    },
  );

  it.each(FORMULARIOS_INVALIDOS)(
    '%s: o foco vai para o primeiro campo inválido',
    (_nome, sobrescritas, camposInvalidos) => {
      const { elemento } = montarEEnviarInvalido(sobrescritas);

      expect(document.activeElement).toBe(
        elemento.querySelector(`#campo-${camposInvalidos[0]}`),
      );
    },
  );

  it.each(PARES_TODOS_OS_CAMPOS)(
    '%s: mantém o valor digitado no campo %s',
    (_nome, sobrescritas, campo) => {
      const { elemento, valores } = montarEEnviarInvalido(sobrescritas);

      expect(elemento.querySelector(`#campo-${campo}`).value).toBe(
        valores[campo],
      );
    },
  );

  it.each(FORMULARIOS_INVALIDOS)(
    '%s: não chama aoCriar',
    (_nome, sobrescritas) => {
      const { aoCriar } = montarEEnviarInvalido(sobrescritas);

      expect(aoCriar).not.toHaveBeenCalled();
    },
  );

  it.each(FORMULARIOS_INVALIDOS)(
    '%s: ao corrigir e reenviar, nenhum erro nem atributo permanece',
    (_nome, sobrescritas) => {
      const { elemento, aoCriar } = montarEEnviarInvalido(sobrescritas);

      preencherValido(elemento, VALORES_VALIDOS);
      enviar(elemento);

      expect(elemento.querySelectorAll('.erro-campo')).toHaveLength(0);
      expect(elemento.querySelector('[aria-invalid]')).toBeNull();
      expect(elemento.querySelector('[aria-describedby]')).toBeNull();
      expect(aoCriar).toHaveBeenCalledTimes(1);
    },
  );
});

// ---------------------------------------------------------------------------
// Erros fora de campo (solicitante e dataAtual) e Property 5 (mensagens).
// O domínio é simulado: criarChamado devolve os erros combinados no teste.
// ---------------------------------------------------------------------------

/** Faz a próxima chamada de criarChamado devolver os erros dados. */
function simularErros(erros) {
  criarChamado.mockReturnValueOnce({ sucesso: false, erros });
}

// Cargas fixas: devem aparecer como texto literal, nunca como HTML.
const CARGAS_LITERAIS = [
  '<b>x</b>',
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '&lt;i&gt;',
  'linha 1\nlinha 2',
];

describe('criarFormularioNovoChamado - erros fora de campo', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('erro de solicitante aparece em role="alert" ao lado do solicitante', () => {
    simularErros([{ campo: 'solicitante', mensagem: 'Solicitante inválido.' }]);
    const { elemento } = montarFormulario();
    document.body.appendChild(elemento);
    preencherValido(elemento);

    enviar(elemento);

    const alerta = elemento.querySelector('[role="alert"]');
    expect(alerta.textContent).toBe('Solicitante inválido.');
    // Mesmo bloco do texto do solicitante.
    expect(alerta.closest('.campo')).toBe(
      elemento.querySelector('#texto-solicitante').closest('.campo'),
    );
  });

  it('erro de solicitante não move o foco', () => {
    simularErros([{ campo: 'solicitante', mensagem: 'Solicitante inválido.' }]);
    const { elemento } = montarFormulario();
    document.body.appendChild(elemento);
    preencherValido(elemento);
    const botao = elemento.querySelector('button[type="submit"]');
    botao.focus();

    enviar(elemento);

    expect(document.activeElement).toBe(botao);
  });

  it('erro de dataAtual aparece em role="alert" no início do formulário', () => {
    simularErros([{ campo: 'dataAtual', mensagem: 'Data inválida.' }]);
    const { elemento } = montarFormulario();
    preencherValido(elemento);

    enviar(elemento);

    const alerta = elemento.querySelector('[role="alert"]');
    expect(alerta.textContent).toBe('Data inválida.');
    // Está dentro do primeiro bloco do formulário, antes de qualquer campo.
    expect(elemento.firstElementChild.contains(alerta)).toBe(true);
  });

  it('erro de dataAtual não apaga os erros de campo nem os valores', () => {
    simularErros([
      { campo: 'dataAtual', mensagem: 'Data inválida.' },
      { campo: 'titulo', mensagem: 'Título curto.' },
    ]);
    const { elemento } = montarFormulario();
    document.body.appendChild(elemento);
    preencherValido(elemento, { titulo: 'abc', descricao: 'Texto digitado' });

    enviar(elemento);

    expect(elemento.querySelector('#erro-titulo').textContent).toBe(
      'Título curto.',
    );
    expect(elemento.querySelector('[role="alert"]').textContent).toBe(
      'Data inválida.',
    );
    expect(elemento.querySelector('#campo-titulo').value).toBe('abc');
    expect(elemento.querySelector('#campo-descricao').value).toBe(
      'Texto digitado',
    );
    expect(document.activeElement).toBe(
      elemento.querySelector('#campo-titulo'),
    );
  });

  it('descarta o segundo erro do mesmo campo', () => {
    simularErros([
      { campo: 'titulo', mensagem: 'Primeira mensagem.' },
      { campo: 'titulo', mensagem: 'Segunda mensagem.' },
    ]);
    const { elemento } = montarFormulario();
    preencherValido(elemento);

    enviar(elemento);

    const mensagens = elemento.querySelectorAll('.erro-campo');
    expect(mensagens).toHaveLength(1);
    expect(mensagens[0].textContent).toBe('Primeira mensagem.');
    expect(elemento.textContent).not.toContain('Segunda mensagem.');
  });
});

describe('criarFormularioNovoChamado - Property 5 (mensagens de erro literais)', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  // Pares fixos [campo do erro, carga] para cada tipo de destino da mensagem.
  const CAMPOS_DE_ERRO = ['titulo', 'solicitante', 'dataAtual'];
  const PARES_CAMPO_CARGA = CAMPOS_DE_ERRO.flatMap((campo) =>
    CARGAS_LITERAIS.map((carga) => [campo, carga]),
  );

  it.each(PARES_CAMPO_CARGA)(
    'mensagem de %s com carga %j é exibida como texto literal',
    (campo, carga) => {
      simularErros([{ campo, mensagem: carga }]);
      const { elemento } = montarFormulario();
      preencherValido(elemento);

      enviar(elemento);

      // A mensagem fica em textContent, caractere por caractere.
      const exibida = elemento.querySelector(
        campo === 'titulo' ? '#erro-titulo' : '[role="alert"]',
      );
      expect(exibida.textContent).toBe(carga);
      // E nenhum elemento foi criado a partir do texto.
      expect(elemento.querySelector('b, script, img, i')).toBeNull();
    },
  );
});
