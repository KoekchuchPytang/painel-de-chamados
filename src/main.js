// Ponto de entrada da aplicação: é o único lugar que cria as instâncias reais
// (repositório em localStorage e sessão) e as entrega à aplicação.

// Estilos, do mais geral (tokens) ao mais específico (páginas).
import './styles/tokens.css';
import './styles/base.css';
import './styles/componentes.css';
import './styles/paginas.css';

import { montarAplicacao } from './pages/aplicacao.js';
import { criarRepositorioChamadosLocalStorage } from './services/repositorio-chamados-local-storage.js';
import { criarSessao } from './session/sessao.js';

// Instâncias reais: dados dos chamados no localStorage e perfil atual na sessão.
const repositorio = criarRepositorioChamadosLocalStorage();
const sessao = criarSessao();

// Monta a aplicação dentro do elemento #app do index.html.
montarAplicacao({
  raiz: document.querySelector('#app'),
  repositorio,
  sessao,
  // Único lugar que lê o relógio real; o resto recebe a data por parâmetro.
  obterDataAtual: () => new Date(),
});
