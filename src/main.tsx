// Ponto de entrada da aplicação: é o único lugar que cria as instâncias reais
// (repositório em localStorage e sessão) e as entrega à aplicação.
// Estilos, do mais geral (tokens) ao mais específico (páginas).
import './styles/tokens.css';
import './styles/base.css';
import './styles/componentes.css';
import './styles/paginas.css';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router';
import { ProvedorApp } from './contexto';
import { Aplicacao } from './pages/aplicacao';
import { criarRepositorioChamadosLocalStorage } from './services/repositorio-chamados-local-storage';
import { criarSessao } from './session/sessao';
import { criarPreferenciaTema } from './session/tema';

// Instâncias reais: dados dos chamados no localStorage e perfil atual na sessão.
const repositorio = criarRepositorioChamadosLocalStorage();
const sessao = criarSessao();
// Ao ser criada, já aplica o tema escolhido (data-tema no <html>) antes da primeira tela.
const preferenciaTema = criarPreferenciaTema();

// Monta a aplicação dentro do elemento #app do index.html.
const raiz = document.getElementById('app');
if (raiz === null) {
  throw new Error('Elemento #app não encontrado no index.html.');
}
createRoot(raiz).render(
  // HashRouter: as rotas ficam no hash da URL (funciona no GitHub Pages).
  <HashRouter>
    <ProvedorApp
      repositorio={repositorio}
      sessao={sessao}
      preferenciaTema={preferenciaTema}
      // Único lugar que lê o relógio real; o resto recebe a data por função.
      obterDataAtual={() => new Date()}
    >
      <Aplicacao />
    </ProvedorApp>
  </HashRouter>,
);
