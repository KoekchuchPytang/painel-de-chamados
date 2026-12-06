// Formulário de novo chamado.
// O componente só monta os campos e repassa os dados ao domínio (`criarChamado`).
// Todas as regras de validação ficam em src/domain.
// Nesta etapa os erros de validação ainda NÃO são exibidos (vêm na tarefa 2.6).

import { criarChamado } from '../domain/modelo-chamado.js';
import { CATEGORIAS, PRIORIDADES } from '../domain/constantes.js';
import { criarElemento } from './elemento.js';
import { HASH_LISTA } from './rotas.js';

const MENSAGEM_FALHA_AO_SALVAR =
  'Não foi possível salvar o chamado. Tente novamente.';

/**
 * Cria um <select> com uma opção inicial vazia seguida das opções do domínio.
 *
 * @param {string} id id do select (usado pelo label)
 * @param {string} textoInicial texto da opção inicial (valor vazio)
 * @param {string[]} valores opções na ordem do domínio
 * @returns {HTMLElement}
 */
function criarSelect(id, textoInicial, valores) {
  const opcaoInicial = criarElemento(
    'option',
    { value: '', texto: textoInicial, selected: true },
    [],
  );
  const opcoes = valores.map((valor) =>
    criarElemento('option', { value: valor, texto: valor }, []),
  );
  return criarElemento('select', { id, name: id }, [opcaoInicial, ...opcoes]);
}

/**
 * Cria o formulário de novo chamado.
 *
 * No envio: impede o envio nativo, monta os dados, chama `criarChamado` uma vez
 * e, se deu certo, chama `aoCriar(chamado)`. Se `aoCriar` lançar um erro,
 * mostra uma mensagem de falha e mantém os valores digitados.
 *
 * @param {{
 *   sessao: {
 *     obterUsuarioAtual: () => { nome: string },
 *     aoMudarUsuario: (ouvinte: (usuario: { nome: string }) => void) => () => void,
 *   },
 *   obterDataAtual: () => Date,
 *   aoCriar: (chamado: import('../domain/modelo-chamado.js').Chamado) => void,
 * }} parametros
 * @returns {{ elemento: HTMLFormElement, destruir: () => void }}
 *   `destruir` cancela a assinatura em `aoMudarUsuario`.
 */
export function criarFormularioNovoChamado({
  sessao,
  obterDataAtual,
  aoCriar,
}) {
  // Campos editáveis, cada um com seu label (ligado por for/id).
  const campoTitulo = criarElemento(
    'input',
    { id: 'campo-titulo', name: 'titulo', type: 'text' },
    [],
  );
  const campoDescricao = criarElemento(
    'textarea',
    { id: 'campo-descricao', name: 'descricao', rows: '5' },
    [],
  );
  const campoCategoria = criarSelect(
    'campo-categoria',
    'Selecione a categoria',
    CATEGORIAS,
  );
  const campoPrioridade = criarSelect(
    'campo-prioridade',
    'Selecione a prioridade',
    PRIORIDADES,
  );

  // Solicitante: só texto, sem campo para digitar outro nome.
  const textoSolicitante = criarElemento(
    'span',
    { id: 'texto-solicitante', texto: sessao.obterUsuarioAtual().nome },
    [],
  );

  // Área onde aparece a mensagem de falha ao salvar.
  const areaAlerta = criarElemento('div', { classe: 'alerta-formulario' }, []);

  const botaoCriar = criarElemento('button', { type: 'submit' }, [
    'Criar chamado',
  ]);
  const linkCancelar = criarElemento('a', { href: HASH_LISTA }, ['Cancelar']);

  const formulario = /** @type {HTMLFormElement} */ (
    criarElemento(
      'form',
      { classe: 'formulario-novo-chamado', novalidate: true },
      [
        areaAlerta,
        criarElemento('div', { classe: 'campo' }, [
          criarElemento('label', { for: 'campo-titulo' }, ['Título']),
          campoTitulo,
        ]),
        criarElemento('div', { classe: 'campo' }, [
          criarElemento('label', { for: 'campo-descricao' }, ['Descrição']),
          campoDescricao,
        ]),
        criarElemento('div', { classe: 'campo' }, [
          criarElemento('label', { for: 'campo-categoria' }, ['Categoria']),
          campoCategoria,
        ]),
        criarElemento('div', { classe: 'campo' }, [
          criarElemento('label', { for: 'campo-prioridade' }, ['Prioridade']),
          campoPrioridade,
        ]),
        criarElemento('div', { classe: 'campo' }, [
          criarElemento('span', {}, ['Solicitante: ']),
          textoSolicitante,
        ]),
        criarElemento('div', { classe: 'acoes-formulario' }, [
          botaoCriar,
          linkCancelar,
        ]),
      ],
    )
  );

  formulario.addEventListener('submit', (evento) => {
    // Evita que o navegador recarregue a página.
    evento.preventDefault();
    areaAlerta.replaceChildren();

    const dados = {
      titulo: /** @type {HTMLInputElement} */ (campoTitulo).value,
      descricao: /** @type {HTMLTextAreaElement} */ (campoDescricao).value,
      categoria: /** @type {HTMLSelectElement} */ (campoCategoria).value,
      prioridade: /** @type {HTMLSelectElement} */ (campoPrioridade).value,
      solicitante: sessao.obterUsuarioAtual().nome,
    };

    // A validação e a criação do chamado são regras do domínio.
    const resultado = criarChamado(dados, obterDataAtual());

    // Com erros de validação, nada é salvo e os valores continuam nos campos.
    // (A exibição dos erros será feita na tarefa 2.6.)
    if (!resultado.sucesso) {
      return;
    }

    try {
      aoCriar(resultado.chamado);
    } catch {
      // Falha ao salvar: avisa a pessoa e mantém o que ela digitou.
      areaAlerta.appendChild(
        criarElemento(
          'p',
          { role: 'alert', texto: MENSAGEM_FALHA_AO_SALVAR },
          [],
        ),
      );
    }
  });

  // Se o usuário atual mudar, o nome do solicitante exibido acompanha.
  const cancelarAssinatura = sessao.aoMudarUsuario((usuario) => {
    textoSolicitante.textContent = usuario.nome;
  });

  return { elemento: formulario, destruir: cancelarAssinatura };
}
