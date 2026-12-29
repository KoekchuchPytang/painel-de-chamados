import { HASH_LISTA } from '../components/rotas';

/** Página exibida quando o hash da URL não corresponde a nenhuma rota. */
export function PaginaNaoEncontrada() {
  return (
    <section className="pagina-nao-encontrada">
      <h2>Página não encontrada.</h2>
      <a href={HASH_LISTA}>Voltar para a lista</a>
    </section>
  );
}
