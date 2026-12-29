import type { ReactNode } from 'react';
import type { Chamado } from '../domain/modelo-chamado';
import { AvisoDeParado } from './aviso-de-parado';
import { BadgePrioridade, BadgeStatus } from './badge';
import { formatarDataHora } from './formatacao';
import { montarHashDetalhe } from './rotas';

// Texto mostrado quando o chamado ainda não tem responsável.
const TEXTO_SEM_RESPONSAVEL = 'Sem responsável';

type PropriedadesLinha = {
  rotulo: string; // texto fixo, ex.: "Categoria:"
  campo: string; // nome do campo, vai para data-campo
  children: ReactNode;
};

// Uma linha do card: rótulo fixo + valor em um elemento próprio.
function LinhaDoCard({ rotulo, campo, children }: PropriedadesLinha) {
  return (
    <p className="card-linha">
      <span className="card-rotulo">{rotulo}</span>{' '}
      <span data-campo={campo}>{children}</span>
    </p>
  );
}

/**
 * Resumo de um chamado na lista. O único link do card é o do título.
 * Todo texto de pessoas (título, solicitante...) entra como texto do JSX,
 * que o React já escapa: "<b>x</b>" aparece literal, sem virar HTML.
 */
export function CardChamado({ chamado }: { chamado: Chamado }) {
  return (
    <article className="card">
      <h3 className="card-titulo">
        <a href={montarHashDetalhe(String(chamado.id))}>{chamado.titulo}</a>
      </h3>
      <AvisoDeParado chamado={chamado} />
      <LinhaDoCard rotulo="Status:" campo="status">
        <BadgeStatus status={chamado.status} />
      </LinhaDoCard>
      <LinhaDoCard rotulo="Prioridade:" campo="prioridade">
        <BadgePrioridade prioridade={chamado.prioridade} />
      </LinhaDoCard>
      <LinhaDoCard rotulo="Categoria:" campo="categoria">
        {chamado.categoria}
      </LinhaDoCard>
      <LinhaDoCard rotulo="Solicitante:" campo="solicitante">
        {chamado.solicitante}
      </LinhaDoCard>
      <LinhaDoCard rotulo="Responsável:" campo="responsavel">
        {chamado.responsavel ?? TEXTO_SEM_RESPONSAVEL}
      </LinhaDoCard>
      <LinhaDoCard rotulo="Criado em:" campo="dataCriacao">
        {formatarDataHora(chamado.dataCriacao)}
      </LinhaDoCard>
    </article>
  );
}
