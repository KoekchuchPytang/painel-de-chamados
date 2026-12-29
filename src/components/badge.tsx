// Badges (etiquetas coloridas) de status e prioridade.
// Substitui o badges.js no React. O badges.js continua existindo só porque o
// detalhe antigo ainda o usa; ele some junto com a ponte no próximo PR.
import { PRIORIDADES, Status } from '../domain/constantes';

// Status -> classe de cor. As chaves vêm das constantes do domínio.
const CLASSES_STATUS: Record<string, string> = {
  [Status.ABERTO]: 'badge-status-aberto',
  [Status.EM_ANDAMENTO]: 'badge-status-em-andamento',
  [Status.RESOLVIDO]: 'badge-status-resolvido',
  [Status.FECHADO]: 'badge-status-fechado',
};

// Prioridade -> classe de cor (PRIORIDADES está na ordem Baixa, Média, Alta, Crítica).
const CLASSES_PRIORIDADE: Record<string, string> = {
  [PRIORIDADES[0]]: 'badge-prioridade-baixa',
  [PRIORIDADES[1]]: 'badge-prioridade-media',
  [PRIORIDADES[2]]: 'badge-prioridade-alta',
  [PRIORIDADES[3]]: 'badge-prioridade-critica',
};

type PropriedadesBadge = {
  mapaClasses: Record<string, string>;
  valor: string | null | undefined;
};

// Valor fora do domínio recebe só a classe "badge" (e o texto como veio).
function Badge({ mapaClasses, valor }: PropriedadesBadge) {
  const classes = ['badge'];
  // Object.hasOwn evita confundir o valor com chaves herdadas (ex.: "constructor").
  if (typeof valor === 'string' && Object.hasOwn(mapaClasses, valor)) {
    classes.push(mapaClasses[valor]);
  }
  return <span className={classes.join(' ')}>{valor ?? ''}</span>;
}

/** Badge de status: <span class="badge badge-status-<x>">texto</span>. */
export function BadgeStatus({ status }: { status: string | null | undefined }) {
  return <Badge mapaClasses={CLASSES_STATUS} valor={status} />;
}

/** Badge de prioridade: <span class="badge badge-prioridade-<x>">texto</span>. */
export function BadgePrioridade({
  prioridade,
}: {
  prioridade: string | null | undefined;
}) {
  return <Badge mapaClasses={CLASSES_PRIORIDADE} valor={prioridade} />;
}
