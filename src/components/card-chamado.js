import { criarAvisoParado } from './aviso-parado.js';
import { criarBadgePrioridade, criarBadgeStatus } from './badges.js';
import { criarElemento } from './elemento.js';
import { formatarDataHora } from './formatacao.js';
import { montarHashDetalhe } from './rotas.js';

// Texto mostrado quando o chamado ainda não tem responsável.
const TEXTO_SEM_RESPONSAVEL = 'Sem responsável';

/**
 * Monta uma linha do card: um rótulo fixo e o valor em um elemento próprio,
 * identificado por `data-campo` (facilita achar o campo nos testes).
 * @param {string} rotulo Texto fixo, ex.: "Categoria:"
 * @param {string} campo Nome do campo, usado em data-campo
 * @param {string|Node} valor Texto ou nó DOM (como um badge)
 * @returns {HTMLElement}
 */
function criarLinhaDoCard(rotulo, campo, valor) {
  return criarElemento('p', { classe: 'card-linha' }, [
    criarElemento('span', { classe: 'card-rotulo', texto: rotulo }),
    ' ',
    criarElemento('span', { 'data-campo': campo }, [valor]),
  ]);
}

/**
 * Resumo de um Chamado na lista.
 * Estrutura: <article class="card"> com <h3><a href="#/chamado/<id codificado>">título</a></h3>
 * e, cada um em um elemento próprio com `data-campo`: status (badge), prioridade (badge),
 * categoria, solicitante, responsavel ("Sem responsável" quando null) e dataCriacao.
 * O único link do card é o do título.
 * Se o chamado estiver parado, mostra o aviso "Parado há mais de 3 dias" abaixo do título.
 * @param {import('../domain/modelo-chamado.js').Chamado} chamado
 * @param {() => Date} [obterDataAtual] devolve a data atual; sem ela, não há aviso
 * @returns {HTMLElement}
 */
export function criarCardChamado(chamado, obterDataAtual) {
  // O título é um link para a página de detalhe do chamado.
  const link = criarElemento('a', {
    href: montarHashDetalhe(chamado.id),
    texto: chamado.titulo,
  });

  // Sem responsável (null), mostra o texto padrão.
  const responsavel = chamado.responsavel ?? TEXTO_SEM_RESPONSAVEL;

  // Aviso de parado (ou null, que o criarElemento não deve receber como filho).
  const aviso = criarAvisoParado(chamado, obterDataAtual);

  return criarElemento('article', { classe: 'card' }, [
    criarElemento('h3', { classe: 'card-titulo' }, [link]),
    ...(aviso ? [aviso] : []),
    criarLinhaDoCard('Status:', 'status', criarBadgeStatus(chamado.status)),
    criarLinhaDoCard(
      'Prioridade:',
      'prioridade',
      criarBadgePrioridade(chamado.prioridade),
    ),
    criarLinhaDoCard('Categoria:', 'categoria', chamado.categoria),
    criarLinhaDoCard('Solicitante:', 'solicitante', chamado.solicitante),
    criarLinhaDoCard('Responsável:', 'responsavel', responsavel),
    // Data inválida vira "Data indisponível" dentro de formatarDataHora.
    criarLinhaDoCard(
      'Criado em:',
      'dataCriacao',
      formatarDataHora(chamado.dataCriacao),
    ),
  ]);
}
