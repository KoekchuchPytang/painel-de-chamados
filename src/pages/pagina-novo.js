import { criarElemento } from '../components/elemento.js';
import { criarFormularioNovoChamado } from '../components/formulario-novo-chamado.js';
import { montarHashDetalhe } from '../components/rotas.js';

/**
 * @typedef {import('../services/repositorio-chamados.js').RepositorioChamados} RepositorioChamados
 * @typedef {ReturnType<typeof import('../session/sessao.js').criarSessao>} Sessao
 */

/**
 * Página de novo chamado: compõe o formulário e salva o chamado criado.
 * - O formulário valida e monta o chamado (regras do domínio).
 * - Esta página só o grava no repositório e navega para o detalhe.
 * - Se `salvar` lançar erro, o formulário mostra a mensagem de falha
 *   e mantém o que a pessoa digitou (a página não navega).
 *
 * @param {{
 *   repositorio: RepositorioChamados,
 *   sessao: Sessao,
 *   obterDataAtual: () => Date,
 *   navegar: (hash: string) => void
 * }} dependencias
 * @returns {{ elemento: HTMLElement, destruir: () => void }}
 */
export function criarPaginaNovo({
  repositorio,
  sessao,
  obterDataAtual,
  navegar,
}) {
  const formulario = criarFormularioNovoChamado({
    sessao,
    obterDataAtual,
    // Chamado pelo formulário só quando os dados são válidos.
    aoCriar: (chamado) => {
      // O repositório gera o id; usamos o chamado salvo para ir ao detalhe.
      const salvo = repositorio.salvar(chamado);
      navegar(montarHashDetalhe(salvo.id));
    },
  });

  const elemento = criarElemento('section', { classe: 'pagina-novo' }, [
    criarElemento('h2', { texto: 'Novo chamado' }),
    formulario.elemento,
  ]);

  // Cancela a assinatura do formulário na sessão.
  function destruir() {
    formulario.destruir();
  }

  return { elemento, destruir };
}
