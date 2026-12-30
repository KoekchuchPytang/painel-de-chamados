import { useState } from 'react';
import { BarraControles } from '../components/barra-controles';
import type { EstadoLista } from '../components/barra-controles';
import { BotaoExportarCsv } from '../components/botao-exportar-csv';
import { ListaChamados } from '../components/lista-chamados';
import { HASH_NOVO } from '../components/rotas';
import { useRepositorio } from '../contexto';
import { FILTROS_VAZIOS, filtrarChamados } from '../domain/filtragem-chamados';
import type { Chamado } from '../domain/modelo-chamado';
import { Ordenacao, ordenarChamados } from '../domain/ordenacao-chamados';

// Lê o repositório uma vez. Se falhar, devolve null (a página mostra o alerta).
function lerChamados(
  listarTodos: () => Chamado[],
): { chamados: Chamado[] } | null {
  try {
    return { chamados: listarTodos() };
  } catch {
    return null;
  }
}

/**
 * Página da lista de chamados, com filtros, busca e ordenação.
 * - Lê os chamados do repositório uma única vez (useState com função inicial).
 * - A cada mudança nos controles, primeiro filtra e depois ordena (domínio).
 * - Em erro de leitura mostra só o alerta, sem a barra.
 */
export function PaginaLista() {
  const repositorio = useRepositorio();
  const [leitura] = useState(() => lerChamados(repositorio.listarTodos));
  // Começa sem filtros, sem busca, mais antigo primeiro.
  const [estado, setEstado] = useState<EstadoLista>({
    filtros: { ...FILTROS_VAZIOS },
    termoBusca: '',
    ordenacao: Ordenacao.MAIS_ANTIGO_PRIMEIRO,
  });

  if (leitura === null) {
    return (
      <section className="pagina-lista">
        <h2>Chamados</h2>
        <div className="resultados">
          <p role="alert">
            Não foi possível carregar os chamados. Tente novamente.
          </p>
        </div>
      </section>
    );
  }

  const { chamados } = leitura;
  const filtrados = filtrarChamados(
    chamados,
    estado.filtros,
    estado.termoBusca,
  );
  const ordenados = ordenarChamados(filtrados, estado.ordenacao);
  // O número mostrado é sempre o de cards exibidos.
  const quantidade = ordenados.length;

  return (
    <section className="pagina-lista">
      <h2>Chamados</h2>
      <BarraControles estado={estado} aoMudar={setEstado} />
      <div className="resultados">
        {/* aria-live="polite" faz leitores de tela avisarem quando o número mudar. */}
        <p className="contador" aria-live="polite">
          {quantidade === 1 ? '1 chamado' : `${quantidade} chamados`}
        </p>
        <BotaoExportarCsv chamados={ordenados} />
        {quantidade === 0 && chamados.length === 0 && (
          <>
            <p className="mensagem-vazia">Nenhum chamado cadastrado.</p>
            <a href={HASH_NOVO}>Criar um chamado</a>
          </>
        )}
        {/* Há chamados, mas nenhum passa pelos filtros/busca. */}
        {quantidade === 0 && chamados.length > 0 && (
          <p className="mensagem-sem-resultado">
            Nenhum chamado corresponde aos filtros.
          </p>
        )}
        {quantidade > 0 && <ListaChamados chamados={ordenados} />}
      </div>
    </section>
  );
}
