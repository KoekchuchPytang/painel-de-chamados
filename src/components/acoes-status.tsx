// Botões de ação de status do detalhe do chamado (React).
// O componente só decide QUAIS botões aparecem e avisa a página quando um é clicado.
// As regras de negócio (transições e permissões) ficam em src/domain.
import { useSessao, useUsuarioAtual } from '../contexto';
import { Acao, Status } from '../domain/constantes';
import type { Perfil } from '../domain/constantes';
import type { Chamado } from '../domain/modelo-chamado';
import {
  assumirChamado,
  mudarStatus,
  reabrirChamado,
} from '../domain/regras-status';
import type { ResultadoTransicao, Usuario } from '../domain/regras-status';

/**
 * Descritor de uma ação de status: liga o botão, a permissão, o status
 * exigido e a função do domínio que executa a ação.
 */
export type DescritorAcao = {
  id: string; // identificador (usado em data-acao)
  rotulo: string; // texto do botão
  acaoDePermissao: Acao; // argumento de podeExecutar
  statusExigido: Status; // status em que o botão aparece
  executar: (
    chamado: Chamado,
    usuario: Usuario,
    perfil: Perfil,
    dataAtual: Date,
  ) => ResultadoTransicao;
};

/** Mensagem exibida no lugar dos botões quando o chamado está Fechado. */
const MENSAGEM_FECHADO =
  'Um chamado Fechado é definitivo e não pode mais ser alterado.';

/** Tabela única das ações. A permissão é checada de novo dentro das funções do domínio. */
export const ACOES_DE_STATUS: ReadonlyArray<DescritorAcao> = [
  {
    id: 'assumir',
    rotulo: 'Assumir',
    acaoDePermissao: Acao.ASSUMIR,
    statusExigido: Status.ABERTO,
    executar: (chamado, usuario, _perfil, dataAtual) =>
      assumirChamado(chamado, usuario, dataAtual),
  },
  {
    id: 'avancar',
    rotulo: 'Avançar status',
    acaoDePermissao: Acao.MUDAR_STATUS,
    statusExigido: Status.EM_ANDAMENTO,
    executar: (chamado, _usuario, perfil, dataAtual) =>
      mudarStatus(chamado, Status.RESOLVIDO, perfil, dataAtual),
  },
  {
    id: 'reabrir',
    rotulo: 'Reabrir',
    acaoDePermissao: Acao.MUDAR_STATUS,
    statusExigido: Status.RESOLVIDO,
    executar: (chamado, _usuario, perfil, dataAtual) =>
      reabrirChamado(chamado, perfil, dataAtual),
  },
  {
    id: 'fechar',
    rotulo: 'Fechar',
    acaoDePermissao: Acao.FECHAR,
    statusExigido: Status.RESOLVIDO,
    executar: (chamado, _usuario, perfil, dataAtual) =>
      mudarStatus(chamado, Status.FECHADO, perfil, dataAtual),
  },
];

/**
 * Decide quais ações aparecem: o status do chamado precisa ser igual a
 * statusExigido E podeExecutar(acaoDePermissao) precisa ser verdadeiro.
 * Não tem regra de permissão própria. Fechado ou status desconhecido: lista vazia.
 */
export function definirAcoesVisiveis(
  status: Status,
  podeExecutar: (acao: Acao) => boolean,
): DescritorAcao[] {
  return ACOES_DE_STATUS.filter(
    (acao) =>
      acao.statusExigido === status && podeExecutar(acao.acaoDePermissao),
  );
}

type PropriedadesAcoes = {
  chamado: Chamado;
  aoAcionar: (acao: DescritorAcao) => void;
};

/**
 * Região com os botões das ações visíveis e, para Fechado, a mensagem de
 * chamado definitivo. Não chama o domínio: quem decide e executa é a página.
 */
export function AcoesStatus({ chamado, aoAcionar }: PropriedadesAcoes) {
  const sessao = useSessao();
  // Só para redesenhar os botões quando o usuário muda (podeExecutar depende dele).
  useUsuarioAtual();
  const acoes = definirAcoesVisiveis(chamado.status, sessao.podeExecutar);
  return (
    <div className="acoes-status">
      {acoes.map((acao) => (
        <button
          key={acao.id}
          type="button"
          data-acao={acao.id}
          onClick={() => aoAcionar(acao)}
        >
          {acao.rotulo}
        </button>
      ))}
      {/* Chamado Fechado não tem ações: mostra o aviso. */}
      {chamado.status === Status.FECHADO && (
        <p className="acoes-status__fechado">{MENSAGEM_FECHADO}</p>
      )}
    </div>
  );
}
