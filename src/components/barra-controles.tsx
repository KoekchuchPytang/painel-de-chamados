// Barra de filtros, busca e ordenação da página de lista.
// O componente só mostra os controles e avisa a página quando algo muda.
// Filtrar e ordenar são regras do domínio e acontecem na página, não aqui.
import { CATEGORIAS, PRIORIDADES, Status } from '../domain/constantes';
import type { Filtros } from '../domain/filtragem-chamados';
import { Ordenacao } from '../domain/ordenacao-chamados';
import type { OrdenacaoPorData } from '../domain/ordenacao-chamados';

/** Estado da página de lista (filtros, busca e ordenação). */
export type EstadoLista = {
  filtros: Filtros;
  termoBusca: string;
  ordenacao: OrdenacaoPorData;
};

type PropriedadesSelectFiltro = {
  id: string;
  rotulo: string;
  textoInicial: string; // "Todos" ou "Todas" (opção com value="")
  valores: readonly string[];
  valorSelecionado: string;
  aoEscolher: (valor: string) => void;
};

// Um campo da barra: label + select com a opção vazia seguida dos valores.
function SelectFiltro({
  id,
  rotulo,
  textoInicial,
  valores,
  valorSelecionado,
  aoEscolher,
}: PropriedadesSelectFiltro) {
  return (
    <div className="campo-barra">
      <label htmlFor={id}>{rotulo}</label>
      <select
        id={id}
        name={id}
        value={valorSelecionado}
        onChange={(evento) => aoEscolher(evento.target.value)}
      >
        <option value="">{textoInicial}</option>
        {valores.map((valor) => (
          <option key={valor} value={valor}>
            {valor}
          </option>
        ))}
      </select>
    </div>
  );
}

type PropriedadesBarra = {
  estado: EstadoLista;
  aoMudar: (estado: EstadoLista) => void;
};

/**
 * É um <div role="search"> e não um <form>: assim, Enter no campo de busca
 * não envia nada. A cada mudança chama `aoMudar` com um estado novo.
 */
export function BarraControles({ estado, aoMudar }: PropriedadesBarra) {
  return (
    <div role="search" className="barra-controles">
      <div className="campo-barra">
        <label htmlFor="campo-busca">Buscar</label>
        <input
          id="campo-busca"
          name="busca"
          type="search"
          value={estado.termoBusca}
          onChange={(evento) =>
            aoMudar({ ...estado, termoBusca: evento.target.value })
          }
        />
      </div>
      <SelectFiltro
        id="filtro-status"
        rotulo="Status"
        textoInicial="Todos"
        valores={Object.values(Status)}
        valorSelecionado={estado.filtros.status}
        aoEscolher={(status) =>
          aoMudar({ ...estado, filtros: { ...estado.filtros, status } })
        }
      />
      <SelectFiltro
        id="filtro-categoria"
        rotulo="Categoria"
        textoInicial="Todas"
        valores={CATEGORIAS}
        valorSelecionado={estado.filtros.categoria}
        aoEscolher={(categoria) =>
          aoMudar({ ...estado, filtros: { ...estado.filtros, categoria } })
        }
      />
      <SelectFiltro
        id="filtro-prioridade"
        rotulo="Prioridade"
        textoInicial="Todas"
        valores={PRIORIDADES}
        valorSelecionado={estado.filtros.prioridade}
        aoEscolher={(prioridade) =>
          aoMudar({ ...estado, filtros: { ...estado.filtros, prioridade } })
        }
      />
      {/* Ordenação: sem opção vazia; "Mais antigo primeiro" é o padrão. */}
      <div className="campo-barra">
        <label htmlFor="ordenacao">Ordenar por</label>
        <select
          id="ordenacao"
          name="ordenacao"
          value={estado.ordenacao}
          onChange={(evento) =>
            aoMudar({
              ...estado,
              ordenacao: evento.target.value as OrdenacaoPorData,
            })
          }
        >
          <option value={Ordenacao.MAIS_ANTIGO_PRIMEIRO}>
            Mais antigo primeiro
          </option>
          <option value={Ordenacao.MAIS_RECENTE_PRIMEIRO}>
            Mais recente primeiro
          </option>
        </select>
      </div>
    </div>
  );
}
