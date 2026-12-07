// Formulário para comentar um chamado: label, textarea e botão "Comentar".
// O componente só repassa o texto digitado; quem valida e grava é a página.

import { criarElemento } from './elemento.js';

/**
 * Cria o formulário de comentário.
 * Ao enviar, chama aoEnviar(texto) com o texto como foi digitado (o domínio
 * faz o trim). O texto digitado só é mantido ou limpo pela página: se ela
 * redesenhar o formulário, ele volta vazio; se não, o texto continua.
 *
 * @param {{ aoEnviar: (texto: string) => void }} parametros
 * @returns {HTMLFormElement}
 */
export function criarFormularioComentario({ aoEnviar }) {
  const campo = /** @type {HTMLTextAreaElement} */ (
    criarElemento('textarea', {
      id: 'campo-comentario',
      name: 'comentario',
      rows: '3',
    })
  );

  const formulario = /** @type {HTMLFormElement} */ (
    criarElemento('form', { classe: 'formulario-comentario' }, [
      criarElemento('div', { classe: 'campo' }, [
        criarElemento('label', { for: 'campo-comentario' }, ['Comentário']),
        campo,
      ]),
      criarElemento('button', { type: 'submit', texto: 'Comentar' }),
    ])
  );

  formulario.addEventListener('submit', (evento) => {
    // Evita recarregar a página.
    evento.preventDefault();
    aoEnviar(campo.value);
  });

  return formulario;
}
