import { criarBarraControles } from '../components/barra-controles.js';
import { criarElemento } from '../components/elemento.js';
import { criarListaChamados } from '../components/lista-chamados.js';
import { HASH_NOVO } from '../components/rotas.js';
import {
  FILTROS_VAZIOS,
  filtrarChamados,
} from '../domain/filtragem-chamados.js';
import { Ordenacao, ordenarChamados } from '../domain/ordenacao-chamados.js';

/**
 * @typedef {import('../services/repositorio-chamados.js').RepositorioChamados} RepositorioChamados
 * @typedef {ReturnType<typeof import('../session/sessao.js').criarSessao>} Sessao
 * @typedef {import('../components/barra-controles.js').EstadoLista} EstadoLista
 */

/**
 * Página da lista de chamados, com filtros, busca e ordenação.
 * - Lê os chamados do repositório exatamente 1 vez.
 * - A barra de controles é criada uma única vez e nunca recriada
 *   (assim o campo de busca mantém foco e texto).
 * - A cada mudança, só a região de resultados (contador, lista e mensagens)
 *   é refeita: primeiro filtra, depois ordena.
 * - Em erro de leitura mostra só o alerta, sem a barra.
 * - Não depende do usuário atual, então não assina a sessão.
 *
 * @param {{ repositorio: RepositorioChamados, sessao: Sessao, obterDataAtual?: () => Date }} dependencias
 *   `sessao` faz parte do contrato comum das páginas, mas esta página não a usa.
 *   `obterDataAtual` é repassada aos cards para o aviso de chamado parado.
 * @returns {{ elemento: HTMLElement, destruir: () => void }}
 */
export function criarPaginaLista({ repositorio, obterDataAtual }) {
  const titulo = criarElemento('h2', { texto: 'Chamados' });

  // Região onde ficam o contador, os cards ou as mensagens.
  const regiaoResultados = criarElemento('div', { classe: 'resultados' });

  const elemento = criarElemento('section', { classe: 'pagina-lista' }, [
    titulo,
  ]);

  // Única leitura do repositório. Se falhar, mostramos só o aviso de erro.
  /** @type {Array<import('../domain/modelo-chamado.js').Chamado>} */
  let chamadosLidos;
  try {
    chamadosLidos = repositorio.listarTodos();
  } catch {
    regiaoResultados.replaceChildren(
      criarElemento('p', {
        role: 'alert',
        texto: 'Não foi possível carregar os chamados. Tente novamente.',
      }),
    );
    elemento.append(regiaoResultados);
    return { elemento, destruir() {} };
  }

  // Estado atual dos controles (começa sem filtros, sem busca, mais antigo primeiro).
  /** @type {EstadoLista} */
  let estado = {
    filtros: { ...FILTROS_VAZIOS },
    termoBusca: '',
    ordenacao: Ordenacao.MAIS_ANTIGO_PRIMEIRO,
  };

  /** Refaz só a região de resultados a partir de `chamadosLidos` e `estado`. */
  function atualizarResultados() {
    const filtrados = filtrarChamados(
      chamadosLidos,
      estado.filtros,
      estado.termoBusca,
    );
    const ordenados = ordenarChamados(filtrados, estado.ordenacao);
    regiaoResultados.replaceChildren(
      ...montarResultados(
        ordenados,
        chamadosLidos.length === 0,
        obterDataAtual,
      ),
    );
  }

  // A barra é criada uma única vez; ao mudar, só guardamos o novo estado.
  const barra = criarBarraControles({
    estadoInicial: estado,
    aoMudar(novoEstado) {
      estado = novoEstado;
      atualizarResultados();
    },
  });

  atualizarResultados();
  elemento.append(barra.elemento, regiaoResultados);

  // Nada para cancelar: a página não se inscreve em nenhum evento externo.
  function destruir() {}

  return { elemento, destruir };
}

/**
 * Monta os elementos da região de resultados.
 * @param {Array<import('../domain/modelo-chamado.js').Chamado>} chamados
 *   chamados já filtrados e ordenados
 * @param {boolean} repositorioVazio true se não existe nenhum chamado cadastrado
 * @param {(() => Date)|undefined} obterDataAtual usada no aviso de chamado parado
 * @returns {HTMLElement[]}
 */
function montarResultados(chamados, repositorioVazio, obterDataAtual) {
  // O número mostrado é sempre o de cards exibidos.
  const quantidade = chamados.length;
  const textoContador =
    quantidade === 1 ? '1 chamado' : `${quantidade} chamados`;
  // aria-live="polite" faz leitores de tela avisarem quando o número mudar.
  const contador = criarElemento('p', {
    classe: 'contador',
    'aria-live': 'polite',
    texto: textoContador,
  });

  if (quantidade === 0 && repositorioVazio) {
    const mensagemVazia = criarElemento('p', {
      classe: 'mensagem-vazia',
      texto: 'Nenhum chamado cadastrado.',
    });
    const linkNovo = criarElemento('a', {
      href: HASH_NOVO,
      texto: 'Criar um chamado',
    });
    return [contador, mensagemVazia, linkNovo];
  }

  if (quantidade === 0) {
    // Há chamados, mas nenhum passa pelos filtros/busca.
    const mensagemSemResultado = criarElemento('p', {
      classe: 'mensagem-sem-resultado',
      texto: 'Nenhum chamado corresponde aos filtros.',
    });
    return [contador, mensagemSemResultado];
  }

  return [contador, criarListaChamados(chamados, obterDataAtual)];
}
