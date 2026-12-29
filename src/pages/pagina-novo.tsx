// Página de novo chamado (React): compõe o formulário e salva o chamado criado.
// - O formulário valida e monta o chamado (regras do domínio).
// - Esta página só o grava no repositório e navega para o detalhe.
// - Se `salvar` lançar erro, o formulário mostra a mensagem de falha
//   e mantém o que a pessoa digitou (a página não navega).
import { useNavigate } from 'react-router';
import { FormularioNovoChamado } from '../components/formulario-novo-chamado';
import { montarHashDetalhe } from '../components/rotas';
import { useRepositorio } from '../contexto';
import type { Chamado } from '../domain/modelo-chamado';

export function PaginaNovo() {
  const repositorio = useRepositorio();
  const navegar = useNavigate();

  // Chamado pelo formulário só quando os dados são válidos.
  function aoCriar(chamado: Chamado) {
    // O repositório gera o id; usamos o chamado salvo para ir ao detalhe.
    const salvo = repositorio.salvar(chamado);
    if (salvo.id === null) {
      throw new Error('O repositório não devolveu o id do chamado.');
    }
    // O router usa caminhos sem o "#" inicial do hash.
    navegar(montarHashDetalhe(salvo.id).slice(1));
  }

  return (
    <section className="pagina-novo">
      <h2>Novo chamado</h2>
      <FormularioNovoChamado aoCriar={aoCriar} />
    </section>
  );
}
