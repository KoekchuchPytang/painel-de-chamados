// Barra de filtros, busca e ordenação da página de lista.
// O componente só monta os controles e avisa a página quando algo muda.
// Filtrar e ordenar são regras do domínio e acontecem na página, não aqui.

import { CATEGORIAS, PRIORIDADES, Status } from '../domain/constantes.js';
import { Ordenacao } from '../domain/ordenacao-chamados.js';
import { criarElemento } from './elemento.js';

/** @typedef {import('../domain/filtragem-chamados.js').Filtros} Filtros */
/** @typedef {import('../domain/ordenacao-chamados.js').OrdenacaoPorData} OrdenacaoPorData */

/**
 * Estado da página de lista (filtros, busca e ordenação).
 * @typedef {Object} EstadoLista
 * @property {Filtros} filtros
 * @property {string} termoBusca
 * @property {OrdenacaoPorData} ordenacao
 */

/**
 * Cria um <select> com a opção inicial (value="") seguida das opções dadas.
 * Cada opção é { valor, texto }. A opção igual a `valorSelecionado` fica marcada.
 *
 * @param {string} id id do select (usado pelo label)
 * @param {string} textoInicial texto da opção vazia ("Todos" ou "Todas")
 * @param {{ valor: string, texto: string }[]} opcoes
 * @param {string} valorSelecionado
 * @returns {HTMLSelectElement}
 */
function criarSelect(id, textoInicial, opcoes, valorSelecionado) {
  const todasAsOpcoes = [{ valor: '', texto: textoInicial }, ...opcoes];
  const elementosOpcao = todasAsOpcoes.map((opcao) =>
    criarElemento(
      'option',
      {
        value: opcao.valor,
        texto: opcao.texto,
        selected: opcao.valor === valorSelecionado,
      },
      [],
    ),
  );
  return /** @type {HTMLSelectElement} */ (
    criarElemento('select', { id, name: id }, elementosOpcao)
  );
}

/**
 * Transforma uma lista de valores em opções com o mesmo texto.
 * @param {string[]} valores
 * @returns {{ valor: string, texto: string }[]}
 */
function opcoesIguais(valores) {
  return valores.map((valor) => ({ valor, texto: valor }));
}

/**
 * Agrupa um label e seu controle em um bloco.
 * @param {string} idDoControle
 * @param {string} textoDoLabel
 * @param {HTMLElement} controle
 * @returns {HTMLElement}
 */
function criarCampo(idDoControle, textoDoLabel, controle) {
  return criarElemento('div', { classe: 'campo-barra' }, [
    criarElemento('label', { for: idDoControle }, [textoDoLabel]),
    controle,
  ]);
}

/**
 * Barra de filtros, busca e ordenação. Criada uma única vez por página de lista
 * e nunca recriada, por isso o campo de busca mantém foco, cursor e texto
 * enquanto a lista muda.
 *
 * É um <div role="search"> e não um <form>: assim, Enter no campo de busca
 * não envia nada.
 *
 * A cada mudança (evento `change` nos selects, `input` na busca) chama `aoMudar`
 * com um objeto novo de EstadoLista, lido dos controles naquele momento.
 *
 * @param {{ estadoInicial: EstadoLista, aoMudar: (estado: EstadoLista) => void }} parametros
 * @returns {{ elemento: HTMLElement }}
 */
export function criarBarraControles({ estadoInicial, aoMudar }) {
  const selectStatus = criarSelect(
    'filtro-status',
    'Todos',
    opcoesIguais(Object.values(Status)),
    estadoInicial.filtros.status,
  );
  const selectCategoria = criarSelect(
    'filtro-categoria',
    'Todas',
    opcoesIguais(CATEGORIAS),
    estadoInicial.filtros.categoria,
  );
  const selectPrioridade = criarSelect(
    'filtro-prioridade',
    'Todas',
    opcoesIguais(PRIORIDADES),
    estadoInicial.filtros.prioridade,
  );

  // Busca: o texto inicial vem do estado recebido.
  const campoBusca = /** @type {HTMLInputElement} */ (
    criarElemento(
      'input',
      {
        id: 'campo-busca',
        name: 'busca',
        type: 'search',
        value: estadoInicial.termoBusca,
      },
      [],
    )
  );

  // Ordenação: sem opção vazia; "Mais antigo primeiro" é o padrão.
  const selectOrdenacao = /** @type {HTMLSelectElement} */ (
    criarElemento('select', { id: 'ordenacao', name: 'ordenacao' }, [
      criarElemento(
        'option',
        {
          value: Ordenacao.MAIS_ANTIGO_PRIMEIRO,
          texto: 'Mais antigo primeiro',
        },
        [],
      ),
      criarElemento(
        'option',
        {
          value: Ordenacao.MAIS_RECENTE_PRIMEIRO,
          texto: 'Mais recente primeiro',
        },
        [],
      ),
    ])
  );
  // Só o valor "mais recente primeiro" muda o padrão (igual ao domínio).
  selectOrdenacao.value =
    estadoInicial.ordenacao === Ordenacao.MAIS_RECENTE_PRIMEIRO
      ? Ordenacao.MAIS_RECENTE_PRIMEIRO
      : Ordenacao.MAIS_ANTIGO_PRIMEIRO;

  const barra = criarElemento(
    'div',
    { role: 'search', classe: 'barra-controles' },
    [
      criarCampo('campo-busca', 'Buscar', campoBusca),
      criarCampo('filtro-status', 'Status', selectStatus),
      criarCampo('filtro-categoria', 'Categoria', selectCategoria),
      criarCampo('filtro-prioridade', 'Prioridade', selectPrioridade),
      criarCampo('ordenacao', 'Ordenar por', selectOrdenacao),
    ],
  );

  /** Lê os controles e avisa a página com um estado novo. */
  function avisarMudanca() {
    aoMudar({
      filtros: {
        status: selectStatus.value,
        categoria: selectCategoria.value,
        prioridade: selectPrioridade.value,
      },
      termoBusca: campoBusca.value,
      ordenacao: /** @type {OrdenacaoPorData} */ (selectOrdenacao.value),
    });
  }

  // Selects disparam `change`; o campo de busca dispara `input` a cada tecla.
  [selectStatus, selectCategoria, selectPrioridade, selectOrdenacao].forEach(
    (select) => select.addEventListener('change', avisarMudanca),
  );
  campoBusca.addEventListener('input', avisarMudanca);

  return { elemento: barra };
}
