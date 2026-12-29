// Lista dos comentários de um chamado, em ordem cronológica (React).
// O React escapa o texto: "<b>x</b>" aparece literal, sem virar HTML.
import type { Comentario } from '../domain/modelo-chamado';
import { formatarDataHora } from './formatacao';

/** Texto mostrado quando o chamado ainda não tem comentários. */
const TEXTO_SEM_COMENTARIOS = 'Nenhum comentário ainda.';

/**
 * Seção "Comentários" com autor, data formatada e texto de cada um.
 * Os comentários já são gravados em ordem cronológica (o novo vai ao fim),
 * então a lista é mostrada na ordem em que está.
 */
export function ListaComentarios({
  comentarios,
}: {
  comentarios: Comentario[];
}) {
  return (
    <section className="lista-comentarios">
      <h3>Comentários</h3>
      {comentarios.length === 0 ? (
        <p className="mensagem-vazia">{TEXTO_SEM_COMENTARIOS}</p>
      ) : (
        <ul className="comentarios">
          {/* A lista só cresce no fim, então o índice serve de key. */}
          {comentarios.map((comentario, indice) => (
            <li key={indice} className="comentario">
              <p className="comentario__cabecalho">
                <strong data-campo="comentario-autor">
                  {comentario.autor}
                </strong>
                {' · '}
                <span data-campo="comentario-data">
                  {formatarDataHora(comentario.data)}
                </span>
              </p>
              {/* "texto-multilinha" preserva as quebras de linha via CSS. */}
              <p className="texto-multilinha" data-campo="comentario-texto">
                {comentario.texto}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
