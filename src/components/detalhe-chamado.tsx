// Bloco de informações do chamado (React): título, descrição, badges, pessoas,
// datas e "Comentários: N". Não tem campo nem botão de comentar.
import type { ReactNode } from 'react';
import type { Chamado } from '../domain/modelo-chamado';
import { AvisoDeParado } from './aviso-de-parado';
import { BadgePrioridade, BadgeStatus } from './badge';
import { formatarDataHora } from './formatacao';

// Texto mostrado quando o chamado ainda não tem responsável.
const TEXTO_SEM_RESPONSAVEL = 'Sem responsável';

/** Linha de informação: rótulo fixo e valor em elemento próprio (data-campo). */
function LinhaDoDetalhe({
  rotulo,
  campo,
  children,
}: {
  rotulo: string;
  campo: string;
  children: ReactNode;
}) {
  return (
    <p className="detalhe-linha">
      <span className="detalhe-rotulo">{rotulo}</span>{' '}
      <span data-campo={campo}>{children}</span>
    </p>
  );
}

export function DetalheChamado({ chamado }: { chamado: Chamado }) {
  return (
    <article className="detalhe-chamado">
      <h2 className="detalhe-titulo">{chamado.titulo}</h2>
      {/* Mostra "Parado há mais de 3 dias" só quando o domínio diz que está parado. */}
      <AvisoDeParado chamado={chamado} />
      {/* A descrição é texto puro; as quebras de linha vêm do CSS, sem <br>. */}
      <div className="texto-multilinha" data-campo="descricao">
        {chamado.descricao}
      </div>
      <LinhaDoDetalhe rotulo="Status:" campo="status">
        <BadgeStatus status={chamado.status} />
      </LinhaDoDetalhe>
      <LinhaDoDetalhe rotulo="Prioridade:" campo="prioridade">
        <BadgePrioridade prioridade={chamado.prioridade} />
      </LinhaDoDetalhe>
      <LinhaDoDetalhe rotulo="Categoria:" campo="categoria">
        {chamado.categoria}
      </LinhaDoDetalhe>
      <LinhaDoDetalhe rotulo="Solicitante:" campo="solicitante">
        {chamado.solicitante}
      </LinhaDoDetalhe>
      <LinhaDoDetalhe rotulo="Responsável:" campo="responsavel">
        {chamado.responsavel ?? TEXTO_SEM_RESPONSAVEL}
      </LinhaDoDetalhe>
      {/* Data inválida vira "Data indisponível" dentro de formatarDataHora. */}
      <LinhaDoDetalhe rotulo="Criado em:" campo="dataCriacao">
        {formatarDataHora(chamado.dataCriacao)}
      </LinhaDoDetalhe>
      <LinhaDoDetalhe rotulo="Atualizado em:" campo="dataAtualizacao">
        {formatarDataHora(chamado.dataAtualizacao)}
      </LinhaDoDetalhe>
      <p className="detalhe-linha" data-campo="comentarios">
        Comentários: {chamado.comentarios.length}
      </p>
    </article>
  );
}
