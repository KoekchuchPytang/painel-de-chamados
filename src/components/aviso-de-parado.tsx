// Aviso "Parado há mais de 3 dias". Usa a regra estaParado do domínio.
import { estaParado } from '../domain/chamado-parado';
import type { Chamado } from '../domain/modelo-chamado';
import { useDataAtual } from '../contexto';

// O aviso é texto (e não só cor) para ser acessível.
export const TEXTO_AVISO_PARADO = 'Parado há mais de 3 dias';

/**
 * Mostra o aviso quando o chamado está parado; senão não mostra nada.
 * A regra de "parado" vive no domínio (estaParado); aqui só se decide mostrar.
 */
export function AvisoDeParado({ chamado }: { chamado: Chamado }) {
  const obterDataAtual = useDataAtual();
  if (!estaParado(chamado, obterDataAtual())) {
    return null;
  }
  // role="status" faz leitores de tela anunciarem o aviso com educação.
  return (
    <p className="aviso-parado" data-campo="aviso-parado" role="status">
      {TEXTO_AVISO_PARADO}
    </p>
  );
}
