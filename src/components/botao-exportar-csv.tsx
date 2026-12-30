import { useDataAtual } from '../contexto';
import { gerarCsv, nomeArquivoCsv } from '../domain/gerar-csv';
import type { Chamado } from '../domain/modelo-chamado';
import { baixarTexto } from './baixar-arquivo';

type Propriedades = {
  // Lista exatamente como aparece na tela (já filtrada, buscada e ordenada).
  chamados: Chamado[];
};

/** Botão que baixa em CSV os chamados exibidos. Desabilitado sem chamados. */
export function BotaoExportarCsv({ chamados }: Propriedades) {
  const obterDataAtual = useDataAtual();

  function exportar() {
    baixarTexto(gerarCsv(chamados), nomeArquivoCsv(obterDataAtual()));
  }

  return (
    <button
      type="button"
      className="botao-exportar"
      onClick={exportar}
      disabled={chamados.length === 0}
    >
      Exportar CSV
    </button>
  );
}
