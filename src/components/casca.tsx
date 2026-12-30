// Casca da aplicação: estrutura fixa presente em todas as rotas.
// O header tem título, navegação, seletor de usuário e a mensagem de perfil.
// O main (um só) recebe a página da rota atual através do <Outlet />.
import { Outlet } from 'react-router';
import { usePreferenciaTema, useTema, useUsuarioAtual } from '../contexto';
import { Perfil } from '../domain/constantes';
import { Tema } from '../domain/tema';
import { HASH_LISTA, HASH_NOVO, HASH_RESUMO } from './rotas';
import { SeletorUsuario } from './seletor-usuario';

/** Texto mostrado somente enquanto o perfil atual é Solicitante. */
const MENSAGEM_SOLICITANTE =
  'Como Solicitante, você não pode assumir, mudar o status nem fechar chamados.';

export function Casca() {
  const usuario = useUsuarioAtual();
  const preferenciaTema = usePreferenciaTema();
  const tema = useTema();
  const temaEscuro = tema === Tema.ESCURO;
  return (
    <div className="casca">
      <header className="cabecalho">
        <h1>Painel de Chamados</h1>
        <nav aria-label="Principal">
          <a href={HASH_LISTA}>Chamados</a>
          <a href={HASH_NOVO}>Novo chamado</a>
          <a href={HASH_RESUMO}>Resumo</a>
        </nav>
        <SeletorUsuario />
        {/* Botão de alternar: aria-pressed informa a leitores de tela se o modo escuro está ligado. */}
        <button
          type="button"
          className="botao-tema"
          aria-pressed={temaEscuro}
          onClick={preferenciaTema.alternar}
        >
          Modo escuro
        </button>
        {/* O parágrafo só existe quando o perfil é Solicitante. */}
        <div className="mensagem-perfil">
          {usuario.perfil === Perfil.SOLICITANTE && (
            <p>{MENSAGEM_SOLICITANTE}</p>
          )}
        </div>
      </header>
      <main id="conteudo">
        <Outlet />
      </main>
    </div>
  );
}
