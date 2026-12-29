import { useState } from 'react';
import { BadgePrioridade, BadgeStatus } from '../components/badge';
import { useRepositorio } from '../contexto';
import { ORDEM_STATUS, PRIORIDADES } from '../domain/constantes';
import type { Chamado } from '../domain/modelo-chamado';
import { resumirChamados } from '../domain/resumo-chamados';

type PropriedadesGrupo = {
  titulo: string;
  valores: readonly string[]; // chaves na ordem em que devem aparecer
  contagens: Record<string, number>;
  tipo: 'status' | 'prioridade';
};

// Um grupo de contadores: um título e uma linha por valor (badge + quantidade).
function GrupoResumo({ titulo, valores, contagens, tipo }: PropriedadesGrupo) {
  return (
    <section className="grupo-resumo">
      <h3>{titulo}</h3>
      <ul className="lista-resumo">
        {valores.map((valor) => (
          <li className="contador-resumo" key={valor}>
            {tipo === 'status' ? (
              <BadgeStatus status={valor} />
            ) : (
              <BadgePrioridade prioridade={valor} />
            )}
            <span className="quantidade-resumo">
              {String(contagens[valor])}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

// Lê os chamados uma vez; null indica erro de leitura.
function lerChamados(listarTodos: () => Chamado[]): Chamado[] | null {
  try {
    return listarTodos();
  } catch {
    return null;
  }
}

/** Página de resumo: total de chamados e contadores por status e por prioridade. */
export function PaginaResumo() {
  const repositorio = useRepositorio();
  const [chamados] = useState(() => lerChamados(repositorio.listarTodos));

  if (chamados === null) {
    return (
      <section className="pagina-resumo">
        <h2>Resumo</h2>
        <p role="alert">
          Não foi possível carregar os chamados. Tente novamente.
        </p>
      </section>
    );
  }

  const resumo = resumirChamados(chamados);
  return (
    <section className="pagina-resumo">
      <h2>Resumo</h2>
      <p className="total-resumo">{`Total de chamados: ${resumo.total}`}</p>
      <GrupoResumo
        titulo="Por status"
        valores={ORDEM_STATUS}
        contagens={resumo.porStatus}
        tipo="status"
      />
      <GrupoResumo
        titulo="Por prioridade"
        valores={PRIORIDADES}
        contagens={resumo.porPrioridade}
        tipo="prioridade"
      />
    </section>
  );
}
