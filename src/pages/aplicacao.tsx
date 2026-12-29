// Rotas da aplicação. O main.tsx envolve este componente com HashRouter e Provider.
// Os hashes continuam os mesmos: #/, #/resumo, #/novo e #/chamado/<id>.
import { Route, Routes, useLocation } from 'react-router';
import { Casca } from '../components/casca';
import { PonteLegada } from '../components/ponte-legada';
import { interpretarHash } from '../components/rotas';
import { PaginaLista } from './pagina-lista';
import { PaginaNovo } from './pagina-novo';
import { PaginaNaoEncontrada } from './pagina-nao-encontrada';
import { PaginaResumo } from './pagina-resumo';

// Rota "/chamado/:id". A regra de id válido (1 a 128 caracteres, decodificado)
// continua em interpretarHash; id inválido cai em "não encontrada".
function RotaDetalhe() {
  const { pathname } = useLocation();
  const rota = interpretarHash(`#${pathname}`);
  if (rota.tipo !== 'detalhe') {
    return <PaginaNaoEncontrada />;
  }
  return <PonteLegada tipo="detalhe" id={rota.id} />;
}

export function Aplicacao() {
  return (
    <Routes>
      {/* A casca (menu e seletor de usuário) envolve todas as páginas. */}
      <Route element={<Casca />}>
        <Route path="/" element={<PaginaLista />} />
        <Route path="/resumo" element={<PaginaResumo />} />
        <Route path="/novo" element={<PaginaNovo />} />
        <Route path="/chamado/:id" element={<RotaDetalhe />} />
        <Route path="*" element={<PaginaNaoEncontrada />} />
      </Route>
    </Routes>
  );
}
