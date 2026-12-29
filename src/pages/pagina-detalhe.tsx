// Página de detalhe de um chamado, com as ações de status e os comentários (React).
// O chamado é lido do repositório uma única vez. As regras (transições,
// permissões, comentários) ficam em src/domain; a página só chama o domínio
// e grava o resultado com repositorio.atualizar.
import { useEffect, useState } from 'react';
import { AcoesStatus } from '../components/acoes-status';
import type { DescritorAcao } from '../components/acoes-status';
import { DetalheChamado } from '../components/detalhe-chamado';
import { FormularioComentario } from '../components/formulario-comentario';
import { ListaComentarios } from '../components/lista-comentarios';
import { HASH_LISTA } from '../components/rotas';
import {
  useDataAtual,
  useRepositorio,
  useSessao,
  useUsuarioAtual,
} from '../contexto';
import { adicionarComentario } from '../domain/comentarios';
import { Status } from '../domain/constantes';
import type { Chamado } from '../domain/modelo-chamado';
import type { RepositorioChamados } from '../services/repositorio-chamados';

const MENSAGEM_ERRO_LEITURA =
  'Não foi possível carregar o chamado. Tente novamente.';
const MENSAGEM_ERRO_GRAVACAO =
  'Não foi possível gravar a alteração do chamado. Tente novamente.';

// Resultado da leitura inicial do repositório.
type Leitura =
  | { situacao: 'ok'; chamado: Chamado }
  | { situacao: 'naoEncontrado' }
  | { situacao: 'erro' };

/** Lê o chamado; falha de armazenamento vira situação 'erro' (não lança). */
function ler(repositorio: RepositorioChamados, id: string): Leitura {
  try {
    const chamado = repositorio.buscarPorId(id);
    if (chamado === null) {
      return { situacao: 'naoEncontrado' };
    }
    return { situacao: 'ok', chamado };
  } catch {
    return { situacao: 'erro' };
  }
}

export function PaginaDetalhe({ id }: { id: string }) {
  const repositorio = useRepositorio();
  const sessao = useSessao();
  const obterDataAtual = useDataAtual();
  const usuario = useUsuarioAtual();

  // Única leitura do repositório (a função inicial só roda na primeira vez).
  const [leitura] = useState(() => ler(repositorio, id));
  // Chamado exibido. Só muda quando o repositório grava com sucesso.
  const [chamado, setChamado] = useState<Chamado | null>(
    leitura.situacao === 'ok' ? leitura.chamado : null,
  );
  const [aviso, setAviso] = useState<string | null>(
    leitura.situacao === 'erro' ? MENSAGEM_ERRO_LEITURA : null,
  );

  // Trocar de usuário limpa o alerta; os botões se reavaliam sozinhos.
  useEffect(() => {
    if (leitura.situacao === 'ok') {
      setAviso(null);
    }
  }, [usuario, leitura.situacao]);

  /** Grava o novo chamado; falha de gravação mantém o chamado exibido. */
  function gravar(novo: Chamado): boolean {
    try {
      setChamado(repositorio.atualizar(novo));
      return true;
    } catch {
      setAviso(MENSAGEM_ERRO_GRAVACAO);
      return false;
    }
  }

  /** Clique num botão de ação: usuário, perfil e data são lidos agora. */
  function aoAcionar(descritor: DescritorAcao) {
    if (chamado === null) {
      return;
    }
    setAviso(null);
    // O domínio decide se a transição é permitida.
    const resultado = descritor.executar(
      chamado,
      sessao.obterUsuarioAtual(),
      sessao.obterPerfilAtual(),
      obterDataAtual(),
    );
    if (!resultado.sucesso || !resultado.chamado) {
      // Recusa: mostra o motivo do domínio e não grava nada.
      setAviso(resultado.motivo ?? MENSAGEM_ERRO_GRAVACAO);
      return;
    }
    gravar(resultado.chamado);
  }

  /** Envio do comentário. Devolve true só se gravou (aí o campo é limpo). */
  function aoComentar(texto: string): boolean {
    if (chamado === null) {
      return false;
    }
    setAviso(null);
    const resultado = adicionarComentario(
      chamado,
      sessao.obterUsuarioAtual().nome,
      texto,
      obterDataAtual(),
    );
    if (!resultado.sucesso || !resultado.chamado) {
      setAviso(resultado.motivo ?? MENSAGEM_ERRO_GRAVACAO);
      return false;
    }
    return gravar(resultado.chamado);
  }

  return (
    <section className="pagina-detalhe">
      <a href={HASH_LISTA}>Voltar para a lista</a>
      <div className="regiao-avisos">
        {aviso !== null && <p role="alert">{aviso}</p>}
      </div>
      {leitura.situacao === 'naoEncontrado' && (
        <div className="regiao-detalhe">
          <p className="mensagem-vazia">Chamado não encontrado.</p>
        </div>
      )}
      {chamado !== null && (
        <>
          <div className="regiao-detalhe">
            <DetalheChamado chamado={chamado} />
          </div>
          <div className="regiao-comentarios">
            <ListaComentarios comentarios={chamado.comentarios} />
            {/* Qualquer perfil comenta, exceto em chamado Fechado. */}
            {chamado.status !== Status.FECHADO && (
              <FormularioComentario aoEnviar={aoComentar} />
            )}
          </div>
          <div className="regiao-acoes">
            <AcoesStatus chamado={chamado} aoAcionar={aoAcionar} />
          </div>
        </>
      )}
    </section>
  );
}
