// Seletor de usuário: lista os usuários de demonstração e troca o usuário da sessão.
// Não há campo de texto, login nem senha: só se escolhe alguém da lista fixa.
import { useSessao, useUsuarioAtual } from '../contexto';
import { LISTA_DE_USUARIOS } from '../session/usuarios-demo';

export function SeletorUsuario() {
  const sessao = useSessao();
  const usuarioAtual = useUsuarioAtual();
  return (
    <div className="seletor-usuario">
      <label htmlFor="seletor-usuario">Usuário</label>
      {/* O valor do select é sempre o usuário da sessão; ao trocar, avisamos a sessão. */}
      <select
        id="seletor-usuario"
        value={usuarioAtual.nome}
        onChange={(evento) => sessao.selecionarUsuario(evento.target.value)}
      >
        {LISTA_DE_USUARIOS.map((usuario) => (
          <option key={usuario.nome} value={usuario.nome}>
            {`${usuario.nome} (${usuario.perfil})`}
          </option>
        ))}
      </select>
    </div>
  );
}
