import type { Chamado } from '../domain/modelo-chamado';
import { CardChamado } from './card-chamado';

/**
 * Lista de chamados: um <li> por chamado, na ordem recebida.
 * Não decide estados vazios: quem mostra "Nenhum chamado..." é a página.
 */
export function ListaChamados({ chamados }: { chamados: Chamado[] }) {
  return (
    <ul className="lista-chamados">
      {chamados.map((chamado) => (
        <li className="lista-item" key={chamado.id}>
          <CardChamado chamado={chamado} />
        </li>
      ))}
    </ul>
  );
}
