import { criarAvisoParado } from './aviso-parado.js';
import { criarBadgePrioridade, criarBadgeStatus } from './badges.js';
import { criarElemento } from './elemento.js';
import { formatarDataHora } from './formatacao.js';

// Texto mostrado quando o chamado ainda não tem responsável.
const TEXTO_SEM_RESPONSAVEL = 'Sem responsável';

/**
 * Monta uma linha de informação: rótulo fixo e valor em elemento próprio,
 * identificado por `data-campo` (facilita achar o campo nos testes).
 * @param {string} rotulo Texto fixo, ex.: "Categoria:"
 * @param {string} campo Nome do campo, usado em data-campo
 * @param {string|Node} valor Texto ou nó DOM (como um badge)
 * @returns {HTMLElement}
 */
function criarLinhaDoDetalhe(rotulo, campo, valor) {
  return criarElemento('p', { classe: 'detalhe-linha' }, [
    criarElemento('span', { classe: 'detalhe-rotulo', texto: rotulo }),
    ' ',
    criarElemento('span', { 'data-campo': campo }, [valor]),
  ]);
}

/**
 * Bloco de informações do Chamado: título, descrição (classe "texto-multilinha",
 * que preserva as quebras de linha via CSS), categoria, badges, solicitante,
 * responsável ("Sem responsável" quando null), datas de criação e atualização
 * e "Comentários: N". Não tem campo nem botão de comentar.
 * Se o chamado estiver parado, mostra o aviso "Parado há mais de 3 dias" abaixo do título.
 * @param {import('../domain/modelo-chamado.js').Chamado} chamado
 * @param {() => Date} [obterDataAtual] devolve a data atual; sem ela, não há aviso
 * @returns {HTMLElement}
 */
export function criarDetalheChamado(chamado, obterDataAtual) {
  // Sem responsável (null), mostra o texto padrão.
  const responsavel = chamado.responsavel ?? TEXTO_SEM_RESPONSAVEL;

  // Se "comentarios" não for uma lista, conta 0.
  const quantidadeComentarios = Array.isArray(chamado.comentarios)
    ? chamado.comentarios.length
    : 0;

  // Aviso de parado (ou null, quando não há o que avisar).
  const aviso = criarAvisoParado(chamado, obterDataAtual);

  return criarElemento('article', { classe: 'detalhe-chamado' }, [
    criarElemento('h2', {
      classe: 'detalhe-titulo',
      texto: chamado.titulo,
    }),
    ...(aviso ? [aviso] : []),
    // A descrição é texto puro; as quebras de linha vêm do CSS, sem <br>.
    criarElemento('div', {
      classe: 'texto-multilinha',
      'data-campo': 'descricao',
      texto: chamado.descricao,
    }),
    criarLinhaDoDetalhe('Status:', 'status', criarBadgeStatus(chamado.status)),
    criarLinhaDoDetalhe(
      'Prioridade:',
      'prioridade',
      criarBadgePrioridade(chamado.prioridade),
    ),
    criarLinhaDoDetalhe('Categoria:', 'categoria', chamado.categoria),
    criarLinhaDoDetalhe('Solicitante:', 'solicitante', chamado.solicitante),
    criarLinhaDoDetalhe('Responsável:', 'responsavel', responsavel),
    // Data inválida vira "Data indisponível" dentro de formatarDataHora.
    criarLinhaDoDetalhe(
      'Criado em:',
      'dataCriacao',
      formatarDataHora(chamado.dataCriacao),
    ),
    criarLinhaDoDetalhe(
      'Atualizado em:',
      'dataAtualizacao',
      formatarDataHora(chamado.dataAtualizacao),
    ),
    criarElemento('p', {
      classe: 'detalhe-linha',
      'data-campo': 'comentarios',
      texto: `Comentários: ${quantidadeComentarios}`,
    }),
  ]);
}
