import { criarAcoesStatus } from '../components/acoes-status.js';
import { criarDetalheChamado } from '../components/detalhe-chamado.js';
import { criarElemento } from '../components/elemento.js';
import { criarFormularioComentario } from '../components/formulario-comentario.js';
import { criarListaComentarios } from '../components/lista-comentarios.js';
import { adicionarComentario } from '../domain/comentarios.js';
import { Status } from '../domain/constantes.js';
import { HASH_LISTA } from '../components/rotas.js';

/**
 * @typedef {import('../services/repositorio-chamados.js').RepositorioChamados} RepositorioChamados
 * @typedef {ReturnType<typeof import('../session/sessao.js').criarSessao>} Sessao
 */

const MENSAGEM_ERRO_LEITURA =
  'Não foi possível carregar o chamado. Tente novamente.';
const MENSAGEM_ERRO_GRAVACAO =
  'Não foi possível gravar a alteração do chamado. Tente novamente.';

/**
 * Página de detalhe de um chamado, com as ações de status.
 * - Lê o chamado do repositório exatamente 1 vez, dentro de try/catch.
 * - Chamado inexistente (`null`): mensagem "Chamado não encontrado.".
 * - Erro de leitura: alerta "Não foi possível carregar o chamado. Tente novamente.".
 * - Nos dois casos não mostra dados nem ações, e não assina a sessão.
 * - Sempre mostra um link para a lista.
 * - A página tem três regiões: `regiaoDetalhe`, `regiaoAcoes` e `regiaoAvisos`.
 * - Ao clicar numa ação: o domínio decide; se aceitar, o repositório grava e a
 *   tela é redesenhada; se recusar ou se a gravação falhar, aparece um alerta
 *   e o chamado exibido continua o mesmo.
 * - Ao trocar de usuário, só as ações são reavaliadas (sem reler o repositório).
 *
 * @param {{
 *   repositorio: RepositorioChamados,
 *   sessao: Sessao,
 *   obterDataAtual?: () => Date
 * }} dependencias
 * @param {string} id id do chamado, já decodificado a partir do hash
 * @returns {{ elemento: HTMLElement, destruir: () => void }}
 */
export function criarPaginaDetalhe(
  { repositorio, sessao, obterDataAtual = () => new Date() },
  id,
) {
  const regiaoDetalhe = criarElemento('div', { classe: 'regiao-detalhe' });
  const regiaoComentarios = criarElemento('div', {
    classe: 'regiao-comentarios',
  });
  const regiaoAcoes = criarElemento('div', { classe: 'regiao-acoes' });
  const regiaoAvisos = criarElemento('div', { classe: 'regiao-avisos' });

  // Link para a lista aparece em qualquer resultado (achou, não achou ou erro).
  const linkLista = criarElemento('a', {
    href: HASH_LISTA,
    texto: 'Voltar para a lista',
  });

  // Chamado exibido agora. Só muda quando o repositório grava com sucesso.
  let chamadoAtual = null;

  // Cancela a assinatura da sessão (só existe quando há chamado exibido).
  let cancelarAssinatura = () => {};

  /** Mostra um único alerta na região de avisos, trocando o anterior. */
  function mostrarAlerta(mensagem) {
    regiaoAvisos.replaceChildren(
      criarElemento('p', { role: 'alert', texto: mensagem }),
    );
  }

  /** Redesenha os dados do chamado exibido. */
  function desenharDetalhe() {
    regiaoDetalhe.replaceChildren(
      criarDetalheChamado(chamadoAtual, obterDataAtual),
    );
  }

  /**
   * Redesenha a lista de comentários e, enquanto o chamado não estiver
   * Fechado, o formulário para comentar (qualquer perfil pode comentar).
   */
  function desenharComentarios() {
    regiaoComentarios.replaceChildren(
      criarListaComentarios(chamadoAtual.comentarios),
    );
    if (chamadoAtual.status !== Status.FECHADO) {
      regiaoComentarios.appendChild(
        criarFormularioComentario({ aoEnviar: aoComentar }),
      );
    }
  }

  /** Redesenha os botões, conforme o status do chamado e o usuário atual. */
  function desenharAcoes() {
    regiaoAcoes.replaceChildren(
      criarAcoesStatus({
        chamado: chamadoAtual,
        podeExecutar: sessao.podeExecutar,
        aoAcionar,
      }),
    );
  }

  /**
   * Chamado a cada clique num botão de ação.
   * Usuário, perfil e data são lidos agora, no momento do clique.
   * @param {import('../components/acoes-status.js').DescritorAcao} descritor
   */
  function aoAcionar(descritor) {
    regiaoAvisos.replaceChildren();

    const usuario = sessao.obterUsuarioAtual();
    const perfil = sessao.obterPerfilAtual();
    const dataAtual = obterDataAtual();

    // O domínio decide se a transição é permitida.
    const resultado = descritor.executar(
      chamadoAtual,
      usuario,
      perfil,
      dataAtual,
    );

    if (!resultado.sucesso) {
      // Recusa: mostra o motivo do domínio e não grava nada.
      mostrarAlerta(resultado.motivo);
      return;
    }

    try {
      chamadoAtual = repositorio.atualizar(resultado.chamado);
    } catch {
      // Falha de gravação: o chamado exibido continua o mesmo.
      mostrarAlerta(MENSAGEM_ERRO_GRAVACAO);
      return;
    }

    desenharDetalhe();
    desenharComentarios();
    desenharAcoes();
  }

  /**
   * Chamado ao enviar o formulário de comentário.
   * O autor é o usuário atual e a data é lida agora, no momento do envio.
   * Recusa do domínio ou falha de gravação: mostra o alerta e NÃO redesenha,
   * então o texto digitado continua no campo.
   * @param {string} texto
   */
  function aoComentar(texto) {
    regiaoAvisos.replaceChildren();

    const autor = sessao.obterUsuarioAtual().nome;
    const resultado = adicionarComentario(
      chamadoAtual,
      autor,
      texto,
      obterDataAtual(),
    );

    if (!resultado.sucesso) {
      mostrarAlerta(resultado.motivo);
      return;
    }

    try {
      chamadoAtual = repositorio.atualizar(resultado.chamado);
    } catch {
      mostrarAlerta(MENSAGEM_ERRO_GRAVACAO);
      return;
    }

    // Sucesso: redesenha tudo (o formulário volta vazio).
    desenharDetalhe();
    desenharComentarios();
    desenharAcoes();
  }

  // Única leitura do repositório.
  try {
    const chamado = repositorio.buscarPorId(id);

    if (chamado === null) {
      // Não existe chamado com esse id.
      regiaoDetalhe.append(
        criarElemento('p', {
          classe: 'mensagem-vazia',
          texto: 'Chamado não encontrado.',
        }),
      );
    } else {
      chamadoAtual = chamado;
      desenharDetalhe();
      desenharComentarios();
      desenharAcoes();

      // Trocar de usuário muda quais botões aparecem; o chamado não é relido.
      cancelarAssinatura = sessao.aoMudarUsuario(() => {
        regiaoAvisos.replaceChildren();
        desenharAcoes();
      });
    }
  } catch {
    // Falha de armazenamento: avisa sem mostrar dados nem ações.
    mostrarAlerta(MENSAGEM_ERRO_LEITURA);
  }

  const elemento = criarElemento('section', { classe: 'pagina-detalhe' }, [
    linkLista,
    regiaoAvisos,
    regiaoDetalhe,
    regiaoComentarios,
    regiaoAcoes,
  ]);

  // Cancela a assinatura da sessão ao sair da página.
  function destruir() {
    cancelarAssinatura();
    cancelarAssinatura = () => {};
  }

  return { elemento, destruir };
}
