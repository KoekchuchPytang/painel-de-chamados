// Formulário para comentar um chamado (React): label, textarea e botão "Comentar".
// O componente só repassa o texto digitado; quem valida e grava é a página.
import { useState } from 'react';
import type { FormEvent } from 'react';

type PropriedadesFormularioComentario = {
  // Devolve true quando o comentário foi gravado (aí o campo é limpo).
  aoEnviar: (texto: string) => boolean;
};

export function FormularioComentario({
  aoEnviar,
}: PropriedadesFormularioComentario) {
  const [texto, setTexto] = useState('');

  function aoSubmeter(evento: FormEvent<HTMLFormElement>) {
    // Evita recarregar a página.
    evento.preventDefault();
    // O domínio faz o trim. Se for recusado ou falhar, o texto continua no campo.
    if (aoEnviar(texto)) {
      setTexto('');
    }
  }

  return (
    <form className="formulario-comentario" onSubmit={aoSubmeter}>
      <div className="campo">
        <label htmlFor="campo-comentario">Comentário</label>
        <textarea
          id="campo-comentario"
          name="comentario"
          rows={3}
          value={texto}
          onChange={(evento) => setTexto(evento.target.value)}
        />
      </div>
      <button type="submit">Comentar</button>
    </form>
  );
}
