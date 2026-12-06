# Implementation Plan: Interface

## Overview

Este plano implementa a spec `interface` em JavaScript (ES Modules, sem framework de UI), seguindo os PRs 8 a 11 da seção 7 de `docs/plano-do-projeto.md`. A única dependência nova é o `jsdom` (`devDependencies`), já aprovada no Requirement 17.6. Cada bloco de nível superior corresponde a um PR/branch e termina com um checkpoint (`npm run format`, `npm run lint`, `npm test`) e o lembrete do próximo passo do fluxo. Os blocos são sequenciais: cada branch parte da `main` atualizada depois do merge do PR anterior, feito pela autora.

Convenções (de `.kiro/steering/structure.md` e `tech.md`):

- Código, comentários, mensagens e nomes de variáveis em português. Código simples e comentado, pois a autora precisa explicá-lo em entrevista.
- **O agente não executa `git add`, `git commit`, `git push` nem `gh pr create`.** A autora faz todo o Git, inclusive criar as branches. Cada "ponto de commit" abaixo diz a mensagem e os arquivos que entram, e manda parar e avisar a autora.
- Antes de cada ponto de commit, rodar `npm run format && npm run lint && npm test` (o CI reprova código sem formatação do Prettier).
- Testes parametrizados usam listas fixas de casos (sem `Math.random`) e `it.each`, sem laço (`for`, `while`, `forEach`) dentro de um único `it`. Cada teste deve falhar se a regra que cobre for removida. Cada teste de propriedade traz acima o comentário `// Feature: interface, Property N: <enunciado resumido>`.
- Testes de `src/components` e `src/pages` começam com `// @vitest-environment jsdom` e usam armazenamento em memória (`src/testes/auxiliares.js`), data fixa e `navegar` espião. Nunca tocam o `localStorage` real.
- Textos de usuário entram no DOM só por `criarElemento`, `textContent` ou `createTextNode`.

Pontos de commit extras (fora da lista da seção 7 do plano), sinalizados com **[commit extra]**: o plano lista só 11 mensagens para os PRs 8 a 11, mas o design exige arquivos preparatórios (jsdom, helpers, regra de lint, seletor, casca, barra de controles) que não cabem nelas. Cada commit extra é uma mudança lógica própria, em Conventional Commits.

## Tasks

- [ ] 1. PR 8: lista de chamados (branch `feat/lista-chamados`)
  - [x] 1.1 Lembrete: a autora cria a branch `feat/lista-chamados` a partir da `main` atualizada
    - A autora executa `git switch main`, `git pull` e `git switch -c feat/lista-chamados`; o agente não executa Git
    - Lembrar que a issue correspondente deve estar em "Doing" no quadro
    - Confirmar que o PR 7 (spec `dominio-e-dados`) já foi mergeado por ela
    - _Requirements: 17.6, 17.9_

  - [ ] 1.2 Adicionar o `jsdom` e criar `src/testes/auxiliares.js`
    - Rodar `npm install -D jsdom` (única dependência nova, já aprovada), atualizando `package.json` e `package-lock.json`
    - Criar `src/testes/auxiliares.js` (não é `*.test.js`) com `criarArmazenamentoEmMemoria()` (`getItem`, `setItem`, `removeItem`) e `criarChamadoDeTeste(sobrescritas)`, que monta um Chamado completo com id e datas fixas
    - Não alterar `vite.config.js`: o ambiente jsdom é escolhido por arquivo de teste
    - _Requirements: 17.1, 17.4, 17.5, 17.6, 17.7_

  - [ ] 1.3 **[commit extra]** Ponto de commit: `chore: adiciona jsdom e auxiliares de teste`
    - Rodar `npm run format && npm run lint && npm test`
    - Arquivos que entram: `package.json`, `package-lock.json`, `src/testes/auxiliares.js`
    - Parar e avisar a autora para commitar; o agente não executa Git
    - _Requirements: 17.6, 17.9_

  - [ ] 1.4 Criar `src/components/elemento.js` com `criarElemento`
    - `criarElemento(tag, atributos, filhos)` usando só `createElement`, `textContent`, `createTextNode` e `setAttribute`; `classe` vira `className`, `texto` vira `textContent`; `null`, `undefined` e `false` são ignorados; `true` cria o atributo vazio; nome começando com `on` lança `Error` em português
    - Comentar o código em português, para a autora explicar
    - _Requirements: 15.1, 15.2, 15.3, 16.8_

  - [ ] 1.5 Criar `src/components/formatacao.js` com `formatarDataHora` e `TEXTO_DATA_INDISPONIVEL`
    - Montar `dd/mm/aaaa hh:mm` (pt-BR, 24 h) com `Intl.DateTimeFormat().formatToParts`, aceitando `fusoHorario` opcional
    - Valor que não é `Date` válida devolve `"Data indisponível"`, sem lançar erro
    - _Requirements: 4.4, 4.5, 12.8, 12.9_

  - [ ] 1.6 Criar `src/components/rotas.js` com `interpretarHash`, `montarHashDetalhe`, `HASH_LISTA` e `HASH_NOVO`
    - `interpretarHash` é pura e total: `''`, `'#'`, `'#/'` são lista; `'#/novo'` é novo; `'#/chamado/<id>'` (1 a 128 caracteres após `decodeURIComponent`, sem `/`) é detalhe; todo o resto, incluindo `%` malformado e entradas que não são texto, é `naoEncontrada`
    - `montarHashDetalhe(id)` usa `encodeURIComponent`
    - _Requirements: 1.1, 1.2, 1.3, 1.5, 15.4, 15.5, 15.6_

  - [ ]* 1.7 Escrever testes de `criarElemento` em `src/components/elemento.test.js`
    - Primeira linha `// @vitest-environment jsdom`; um teste para cada função exportada
    - `it.each` com cargas fixas (`'<b>x</b>'`, `'<script>alert(1)</script>'`, `'<img src=x onerror=alert(1)>'`, `'&lt;i&gt;'`, texto com quebra de linha): `textContent` literal e nenhum elemento criado a partir do texto
    - **Property 5: Texto de usuário é sempre literal** (parte do helper: atributo `on*` lança `Error`; `true`, `false`, `null` e `undefined` em atributos)
    - **Validates: Requirements 15.1, 15.3**
    - _Requirements: 15.1, 15.3, 17.1, 17.2_

  - [ ]* 1.8 Escrever teste parametrizado da Property 3 (formatação de data)
    - **Property 3: Formatação de data pt-BR**
    - `it.each` com datas fixas (meia-noite, 23:59, 31/12, 29/02 de ano bissexto, hora 00:05) usando `'UTC'`, e com entradas inválidas (`new Date('x')`, `undefined`, `null`, `'2024-01-01'`, `42`) devolvendo `"Data indisponível"` sem lançar erro
    - **Validates: Requirements 4.4, 4.5, 12.8, 12.9**
    - _Requirements: 4.4, 4.5, 12.8, 12.9, 17.2_

  - [ ]* 1.9 Escrever teste parametrizado da Property 1 (interpretação do hash)
    - **Property 1: Interpretação do hash é total e correta**
    - `it.each` com a lista fixa do design (`''`, `'#'`, `'#/'`, `'#/novo'`, `'#/chamado/abc'`, `'#/chamado/'`, `'#/chamado/a/b'`, `'#/novo/x'`, `'#/outra'`, `'#/chamado/%E0%A4%A'`, id de 128 e de 129 caracteres, `undefined`, `null`, `42`)
    - **Validates: Requirements 1.1, 1.2, 1.3, 1.5, 15.6**
    - _Requirements: 1.1, 1.2, 1.3, 1.5, 15.6, 17.2_

  - [ ]* 1.10 Escrever teste parametrizado da Property 2, parte de `rotas`
    - **Property 2: Ida e volta do id no hash**
    - `it.each` com ids fixos (UUID, `'a b'`, `'a?b'`, `'a#b'`, `'100%'`, `'ação'`, `'x&y=z'`): `interpretarHash(montarHashDetalhe(id))` devolve `{ tipo: 'detalhe', id }` idêntico (a parte do `href` do card fica na tarefa 1.19)
    - **Validates: Requirements 1.3, 15.4, 15.5**
    - _Requirements: 1.3, 15.4, 15.5, 17.2_

  - [ ] 1.11 **[commit extra]** Ponto de commit: `feat: cria helpers de elemento, data e rotas`
    - Rodar `npm run format && npm run lint && npm test`
    - Arquivos que entram: `src/components/elemento.js`, `src/components/formatacao.js`, `src/components/rotas.js` e os testes `*.test.js` correspondentes (se escritos)
    - Parar e avisar a autora para commitar; o agente não executa Git
    - _Requirements: 15.1, 4.4, 1.1_

  - [ ] 1.12 Adicionar a regra ESLint `no-restricted-properties` em `eslint.config.js`
    - Novo bloco para `src/components/**/*.js`, `src/pages/**/*.js` e `src/main.js`, com `ignores: ['**/*.test.js']`, proibindo `innerHTML`, `outerHTML` e `insertAdjacentHTML` com a mensagem "Use textContent ou criarElemento."
    - _Requirements: 15.1, 15.2_

  - [ ] 1.13 Verificar que `npm run lint` rejeita `innerHTML` em componentes
    - Criar temporariamente `src/components/provisorio.js` com `x.innerHTML = ''`, rodar `npm run lint`, confirmar que falha apontando a regra e apagar o arquivo provisório
    - Rodar `npm run lint` de novo e confirmar saída 0
    - _Requirements: 15.2_

  - [ ] 1.14 **[commit extra]** Ponto de commit: `chore: proíbe innerHTML nos componentes`
    - Rodar `npm run format && npm run lint && npm test`
    - Arquivo que entra: `eslint.config.js` (confirmar que `src/components/provisorio.js` foi apagado)
    - Parar e avisar a autora para commitar; o agente não executa Git
    - _Requirements: 15.2_

  - [ ] 1.15 Criar `src/components/badges.js` com `criarBadgeStatus` e `criarBadgePrioridade`
    - `<span class="badge badge-status-<x>">` e `<span class="badge badge-prioridade-<x>">`, com o texto igual ao valor do domínio
    - Dois mapas de classes com chaves calculadas das constantes `Status` e `PRIORIDADES`, sem repetir os textos; 4 classes distintas por tipo
    - Valor fora do domínio (`undefined`, `null`, `''`, `'xyz'`, `5`): só a classe `badge`, texto recebido (vazio para `undefined`, `null` e `''`), sem lançar erro
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_

  - [ ]* 1.16 Escrever teste parametrizado da Property 4 em `src/components/badges.test.js`
    - **Property 4: Badges exibem o valor exato e têm classe distinta**
    - `it.each` sobre `Object.values(Status)` e `PRIORIDADES`, mais a lista fixa de inválidos; conferir que nenhuma classe de cor se repete entre os valores
    - **Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6**
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 17.2_

  - [ ] 1.17 Ponto de commit: `feat: cria badges de status e prioridade`
    - Rodar `npm run format && npm run lint && npm test`
    - Arquivos que entram: `src/components/badges.js` e `src/components/badges.test.js` (se escrito)
    - Observação: o plano lista o card antes dos badges, mas o card usa os badges; por isso o commit dos badges vem primeiro
    - Parar e avisar a autora para commitar; o agente não executa Git
    - _Requirements: 3.1, 3.2_

  - [ ] 1.18 Criar `src/components/card-chamado.js` com `criarCardChamado`
    - `<article class="card">` com `<h3><a href=montarHashDetalhe(id)>título</a></h3>` (único link do card) e, cada um em elemento próprio com `data-campo`: status (badge), prioridade (badge), categoria, solicitante, responsável (`"Sem responsável"` quando `null`) e data de criação (`formatarDataHora`)
    - Todo texto por `criarElemento`
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_

  - [ ]* 1.19 Escrever testes do card em `src/components/card-chamado.test.js`
    - Exemplos: campos em elementos separados, responsável `null` e preenchido, exatamente um link, data inválida mostra `"Data indisponível"` e os demais campos continuam
    - **Property 2: Ida e volta do id no hash** (parte do card): `it.each` com os ids fixos, o `href` do link é `montarHashDetalhe(id)`
    - **Property 5: Texto de usuário é sempre literal** (parte do card): `it.each` com as cargas fixas em título, solicitante e responsável, sem elementos `b`, `script`, `img` ou `i`
    - **Property 3** (parte do card): data formatada igual ao texto montado com os getters locais da mesma `Date`
    - **Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 15.3, 15.4**
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 17.2, 17.5_

  - [ ] 1.20 Ponto de commit: `feat: cria componente de card`
    - Rodar `npm run format && npm run lint && npm test`
    - Arquivos que entram: `src/components/card-chamado.js` e `src/components/card-chamado.test.js` (se escrito)
    - Parar e avisar a autora para commitar; o agente não executa Git
    - _Requirements: 4.1_

  - [ ] 1.21 Criar `src/components/lista-chamados.js` com `criarListaChamados`
    - `<ul class="lista-chamados">` com um `<li>` por Chamado, na ordem recebida; não decide estados vazios
    - _Requirements: 5.1_

  - [ ]* 1.22 Escrever testes em `src/components/lista-chamados.test.js`
    - Um card por Chamado, ordem preservada, lista vazia gera 0 itens
    - _Requirements: 5.1, 17.1_

  - [ ] 1.23 Criar `src/components/seletor-usuario.js` com `criarSeletorUsuario`
    - `<label for="seletor-usuario">Usuário</label>` e `<select id="seletor-usuario">` com uma opção por usuário de `LISTA_DE_USUARIOS` ("Nome (Perfil)"), na ordem da lista, com o usuário atual selecionado
    - No `change`, chamar `sessao.selecionarUsuario(nome)` uma vez; assinar `sessao.aoMudarUsuario` e devolver `{ elemento, destruir }` (`destruir` cancela a assinatura)
    - Sem campo de nome digitado, sem login e sem senha
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.8_

  - [ ]* 1.24 Escrever testes em `src/components/seletor-usuario.test.js`
    - Opções iguais à lista e na ordem; única opção selecionada é a do usuário atual; `selecionarUsuario` chamado uma vez por mudança; `destruir` cancela a assinatura; sem `input` de texto nem de senha
    - _Requirements: 2.1, 2.2, 2.3, 2.5, 2.8, 17.1_

  - [ ] 1.25 Criar `src/components/casca.js` com `criarCasca`
    - `<header>` com título, `<nav>` com links "Chamados" (`#/`) e "Novo chamado" (`#/novo`), seletor de usuário e mensagem de perfil; `<main id="conteudo">` com exatamente um `main` na casca
    - Mensagem "Como Solicitante, você não pode assumir, mudar o status nem fechar chamados." só enquanto o perfil atual é Solicitante, atualizada por `aoMudarUsuario`
    - Devolver `{ elemento, areaPrincipal, destruir }`; `destruir` cancela as duas assinaturas
    - _Requirements: 1.7, 2.4, 2.5, 2.6, 2.7, 16.5_

  - [ ]* 1.26 Escrever testes da casca e da Property 17 em `src/components/casca.test.js`
    - **Property 17: Mensagem de perfil acompanha o usuário atual**
    - `it.each` com pares fixos de troca (Solicitante para Atendente, Atendente para Solicitante, Solicitante para Solicitante) e todos os usuários da lista: a mensagem existe exatamente quando o perfil é Solicitante, e o seletor mostra o novo usuário
    - Exemplos: um único `main`, links Lista e Novo, `destruir` cancela as assinaturas
    - **Validates: Requirements 2.2, 2.3, 2.4, 2.6, 2.7**
    - _Requirements: 1.7, 2.4, 2.6, 2.7, 17.2_

  - [ ] 1.27 **[commit extra]** Ponto de commit: `feat: cria seletor de usuário e casca`
    - Rodar `npm run format && npm run lint && npm test`
    - Arquivos que entram: `src/components/lista-chamados.js`, `src/components/seletor-usuario.js`, `src/components/casca.js` e os testes `*.test.js` correspondentes (se escritos)
    - Parar e avisar a autora para commitar; o agente não executa Git
    - _Requirements: 2.1, 1.7, 5.1_

  - [ ] 1.28 Criar `src/pages/pagina-lista.js` com `criarPaginaLista` (sem filtros ainda)
    - Contrato `Pagina`: `{ elemento: <section>, destruir }`; ler `repositorio.listarTodos()` exatamente 1 vez em `try/catch`
    - Região de resultados com contador (`aria-live="polite"`, número igual ao de cards) e lista de cards na ordem do repositório; 0 chamados: "Nenhum chamado cadastrado." e link para `#/novo`; erro de leitura: `<p role="alert">Não foi possível carregar os chamados. Tente novamente.</p>`, sem cards e sem mensagens de vazio
    - Dados de chamados só pelo `repositorio` recebido; usuário só pela `sessao`
    - _Requirements: 5.1, 5.2, 5.4, 5.5, 5.6, 5.7_

  - [ ] 1.29 Criar `src/pages/pagina-nao-encontrada.js` com `criarPaginaNaoEncontrada`
    - Mensagem "Página não encontrada." e link para `#/`; sem consultar o repositório
    - _Requirements: 1.5, 15.6_

  - [ ] 1.30 Criar `src/pages/roteador.js` com `iniciarRoteador`
    - Em cada renderização: ler o hash, `interpretarHash`, chamar `destruir()` da página anterior, criar a página da rota e `areaPrincipal.replaceChildren(pagina.elemento)`; renderizar ao iniciar e a cada `hashchange`; devolver `{ renderizar, parar }`
    - Erro inesperado ao criar a página exibe a página "não encontrada" em vez de tela vazia
    - Neste PR só `lista` e `naoEncontrada` têm página; as rotas `novo` e `detalhe` caem em "não encontrada" até os PRs 9 e 11 registrarem suas páginas (comentar isso no código)
    - _Requirements: 1.1, 1.4, 1.5, 1.6, 15.6_

  - [ ] 1.31 Criar `src/pages/aplicacao.js` com `montarAplicacao`
    - Compor `criarCasca` e `iniciarRoteador` dentro de `raiz`; `obterDataAtual` padrão `() => new Date()` e `navegar` padrão `(hash) => { janela.location.hash = hash; }`; devolver `{ parar }` que chama os `destruir`
    - _Requirements: 1.4, 1.6, 1.7, 2.5_

  - [ ] 1.32 Criar os arquivos CSS em `src/styles/`
    - `tokens.css` (cores da tabela de contraste do design, espaçamentos, `--cor-foco`), `base.css` (reset leve, tipografia, links, formulários, `:focus-visible` com contorno de 3px), `componentes.css` (badges com 4 classes de status e 4 de prioridade, card, lista, mensagens) e `paginas.css` (casca e páginas), incluindo `.texto-multilinha { white-space: pre-wrap; overflow-wrap: anywhere; }`
    - Sem biblioteca de estilos e sem atributo `style` nos elementos
    - _Requirements: 16.1, 16.2, 16.3, 16.9_

  - [ ] 1.33 Ligar tudo em `src/main.js`
    - Importar os quatro CSS, criar `criarRepositorioChamadosLocalStorage()` e `criarSessao()` (só aqui) e chamar `montarAplicacao({ raiz: document.querySelector('#app'), repositorio, sessao })`
    - `index.html` não muda (já tem `lang="pt-BR"` e `#app`)
    - _Requirements: 1.6, 5.6, 5.7, 16.6_

  - [ ]* 1.34 Escrever testes das páginas em `src/pages/pagina-lista.test.js` e `src/pages/pagina-nao-encontrada.test.js`
    - Repositório e sessão sobre armazenamento em memória; espião em `Storage.prototype.getItem` e `setItem` confirma 0 acessos ao `localStorage` real
    - Exemplos: um card por chamado na ordem do repositório, `listarTodos` chamado 1 vez, lista vazia com link para `#/novo`, erro de leitura em `role="alert"` sem cards nem mensagem de vazio, contador igual ao número de cards, trocar de usuário não relê o repositório, "não encontrada" com link para a lista
    - _Requirements: 5.1, 5.2, 5.4, 5.5, 5.6, 5.7, 17.4_

  - [ ]* 1.35 Escrever testes do roteador e da aplicação, com a Property 18 inicial
    - Em `src/pages/roteador.test.js` e `src/pages/aplicacao.test.js`, usando a `janela` do jsdom, trocando `location.hash` e chamando `renderizar()` (sem esperar `hashchange`)
    - **Property 18: Trocar de página cancela as inscrições da página anterior** (parte deste PR)
    - `it.each` com navegações fixas (lista para rota inválida, rota inválida para lista, `#/novo` e detalhe caindo em "não encontrada"): `#app` tem uma casca com um `<main>` com exatamente um filho de página; sessão que conta registros e cancelamentos confirma que sobram só os ouvintes da casca e da página atual
    - Exemplos: hash válido já presente ao iniciar, `index.html` lido como arquivo contém `lang="pt-BR"` e `id="app"`, `%` malformado exibe "não encontrada" sem consultar o repositório
    - **Validates: Requirements 1.4, 2.4, 13.11**
    - _Requirements: 1.1, 1.4, 1.5, 1.6, 1.7, 15.6, 16.6, 17.2_

  - [ ] 1.36 Ponto de commit: `feat: renderiza lista`
    - Rodar `npm run format && npm run lint && npm test`
    - Arquivos que entram: `src/pages/pagina-lista.js`, `src/pages/pagina-nao-encontrada.js`, `src/pages/roteador.js`, `src/pages/aplicacao.js`, `src/main.js`, `src/styles/tokens.css`, `src/styles/base.css`, `src/styles/componentes.css`, `src/styles/paginas.css` e os testes `*.test.js` das páginas (se escritos)
    - Parar e avisar a autora para commitar; o agente não executa Git
    - _Requirements: 5.1, 1.1, 16.1_

  - [ ] 1.37 Checkpoint: bloco do PR 8 concluído
    - Rodar, nesta ordem, `npm run format`, `npm run lint` e `npm test`, e corrigir o que falhar (correções pequenas, uma mudança lógica por commit, com a autora commitando)
    - Lembrar a autora do próximo passo: `git push -u origin feat/lista-chamados`, abrir o PR com `Closes #N`, esperar o CI ficar verde, **não mergear antes de revisar** (o agente nunca faz merge) e, depois do merge feito por ela, atualizar a `main` e anotar em `docs/uso-de-ia.md` o que foi mudado ou recusado
    - Informar que o próximo bloco é o PR 9, branch `feat/novo-chamado`
    - Ensure all tests pass, ask the user if questions arise.
    - _Requirements: 17.9_

- [ ] 2. PR 9: novo chamado (branch `feat/novo-chamado`)
  - [ ] 2.1 Lembrete: a autora cria a branch `feat/novo-chamado` a partir da `main` atualizada
    - Confirmar que o PR 8 foi mergeado por ela; então `git switch main`, `git pull` e `git switch -c feat/novo-chamado`; o agente não executa Git
    - Lembrar que a issue correspondente deve ir para "Doing"
    - _Requirements: 17.9_

  - [ ] 2.2 Criar `src/components/formulario-novo-chamado.js` com `criarFormularioNovoChamado` (sem exibir erros de validação ainda)
    - Campos com `<label for>`: título (`input`), descrição (`textarea`), categoria e prioridade (`select` com opção inicial `value=""` "Selecione a categoria" / "Selecione a prioridade", seguida de `CATEGORIAS` e `PRIORIDADES` na ordem do domínio)
    - Solicitante em texto somente leitura com o nome do usuário atual (atualizado por `aoMudarUsuario`), botão "Criar chamado" e link "Cancelar" para `#/`
    - No envio: `preventDefault()`, montar `{ titulo, descricao, categoria, prioridade, solicitante }`, chamar `criarChamado(dados, obterDataAtual())` uma vez; com `sucesso: true` chamar `aoCriar(chamado)`; se `aoCriar` lançar, mostrar "Não foi possível salvar o chamado. Tente novamente." em `role="alert"` e manter os valores
    - Com `sucesso: false`, não chamar `aoCriar` e manter os valores (a exibição dos erros vem na tarefa 2.6)
    - Devolver `{ elemento, destruir }`
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.6, 6.7, 6.8, 6.9_

  - [ ] 2.3 Criar `src/pages/pagina-novo.js` e registrá-la no roteador
    - `criarPaginaNovo(dependencias)` compõe o formulário; `aoCriar` faz `const salvo = repositorio.salvar(chamado); navegar(montarHashDetalhe(salvo.id));`; `destruir` chama o `destruir` do formulário
    - Em `src/pages/roteador.js`, a rota `novo` passa a criar a página (a rota `detalhe` continua pendente até o PR 11)
    - Acrescentar em `src/styles/componentes.css` os estilos do formulário e das mensagens de erro (texto vermelho da tabela de contraste, `aria-invalid` com borda e mensagem em texto)
    - _Requirements: 6.5, 6.6, 1.2, 16.9_

  - [ ]* 2.4 Escrever testes do formulário e da página em `src/components/formulario-novo-chamado.test.js` e `src/pages/pagina-novo.test.js`
    - Exemplos: 4 campos e botão, labels vinculados por `for`/`id`, categorias e prioridades na ordem do domínio, opção inicial vazia selecionada, solicitante somente leitura e sem campo de nome livre, `preventDefault` no envio, `criarChamado` chamado uma vez com a data fixa, `salvar` chamado uma vez e `navegar` recebendo `montarHashDetalhe(id salvo)`, falha de `salvar` mantém valores, mostra `role="alert"` e não navega, link Cancelar não chama `criarChamado` nem `salvar`
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.8, 6.9, 17.4, 17.5_

  - [ ] 2.5 Ponto de commit: `feat: adiciona formulário`
    - Rodar `npm run format && npm run lint && npm test`
    - Arquivos que entram: `src/components/formulario-novo-chamado.js`, `src/pages/pagina-novo.js`, `src/pages/roteador.js`, `src/styles/componentes.css` e os testes `*.test.js` correspondentes (se escritos)
    - Parar e avisar a autora para commitar; o agente não executa Git
    - _Requirements: 6.1, 6.5_

  - [ ] 2.6 Exibir os erros de validação no formulário
    - Antes de cada envio, remover mensagens anteriores, `aria-invalid` e a referência em `aria-describedby`
    - Com `sucesso: false`: um `<p id="erro-<campo>" class="erro-campo">` por campo inválido (só o primeiro erro de cada campo, texto idêntico ao do domínio), `aria-invalid="true"` e `aria-describedby` no campo, e foco no primeiro campo com erro na ordem `ORDEM_DOS_CAMPOS = ['titulo', 'descricao', 'categoria', 'prioridade']`
    - Erro de `solicitante`: `<p role="alert">` ao lado do texto do solicitante, sem mover o foco; qualquer outro `campo` (ex.: `dataAtual`): `<p role="alert">` no início do formulário, sem descartar os demais erros nem os valores
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8, 16.9_

  - [ ]* 2.7 Escrever teste parametrizado da Property 13 em `src/components/formulario-novo-chamado.test.js`
    - **Property 13: Erros de validação aparecem um por campo, com acessibilidade e sem perda de dados**
    - `it.each` com formulários inválidos fixos (cada campo vazio isolado, título com 4 caracteres, todos vazios, categoria e prioridade vazias, descrição só com espaços): uma mensagem por campo igual à do domínio, `aria-invalid` e `aria-describedby` só nos campos inválidos, foco no primeiro inválido, valores mantidos, `salvar` não chamado; ao corrigir e reenviar, nenhum erro nem atributo permanece
    - **Validates: Requirements 6.7, 7.1, 7.2, 7.3, 7.4, 7.5**
    - _Requirements: 6.7, 7.1, 7.2, 7.3, 7.4, 7.5, 17.2_

  - [ ]* 2.8 Escrever testes de exemplo dos erros fora de campo e da Property 5 (mensagens)
    - Erro `solicitante` (domínio simulado com `vi.fn`) aparece em `role="alert"` ao lado do solicitante sem mover o foco; erro `dataAtual` aparece em `role="alert"` no início do formulário sem apagar outros erros nem valores; segundo erro do mesmo campo é descartado
    - **Property 5: Texto de usuário é sempre literal** (parte das mensagens de erro): `it.each` com as cargas fixas como mensagem simulada do domínio, exibidas em `textContent` sem criar elementos
    - **Validates: Requirements 7.6, 7.7, 7.8, 15.3**
    - _Requirements: 7.1, 7.6, 7.7, 7.8, 15.3, 17.2_

  - [ ] 2.9 Ponto de commit: `feat: exibe erros de validação`
    - Rodar `npm run format && npm run lint && npm test`
    - Arquivos que entram: `src/components/formulario-novo-chamado.js`, `src/styles/componentes.css` e os testes das tarefas 2.7 e 2.8 em `src/components/formulario-novo-chamado.test.js` (se escritos)
    - Parar e avisar a autora para commitar; o agente não executa Git
    - _Requirements: 7.1, 7.3_

  - [ ] 2.10 Checkpoint: bloco do PR 9 concluído
    - Rodar, nesta ordem, `npm run format`, `npm run lint` e `npm test`, e corrigir o que falhar
    - Lembrar a autora do próximo passo: `git push -u origin feat/novo-chamado`, abrir o PR com `Closes #N`, esperar o CI ficar verde, **não mergear antes de revisar** (o agente nunca faz merge) e, depois do merge feito por ela, atualizar a `main` e anotar em `docs/uso-de-ia.md`
    - Informar que o próximo bloco é o PR 10, branch `feat/filtros-ordenacao`
    - Ensure all tests pass, ask the user if questions arise.
    - _Requirements: 17.9_

- [ ] 3. PR 10: filtros, busca e ordenação (branch `feat/filtros-ordenacao`)
  - [ ] 3.1 Lembrete: a autora cria a branch `feat/filtros-ordenacao` a partir da `main` atualizada
    - Confirmar que o PR 9 foi mergeado por ela; então `git switch main`, `git pull` e `git switch -c feat/filtros-ordenacao`; o agente não executa Git
    - Lembrar que a issue correspondente deve ir para "Doing"
    - _Requirements: 17.9_

  - [ ] 3.2 Criar `src/domain/filtragem-chamados.js` com filtros por status, categoria e prioridade
    - Exportar `FILTROS_VAZIOS` (congelado) e `filtrarChamados(chamados, filtros, termoBusca)`; nesta etapa só os três filtros: lista nova (distinta por identidade), mesma ordem, interseção dos filtros ativos, filtro com valor fora do conjunto válido (inclusive `''`, `undefined`, `null`) ignorado, entrada que não é lista devolve `[]`
    - Validade conferida com `Object.values(Status).includes(...)`, `CATEGORIAS.includes(...)` e `PRIORIDADES.includes(...)`, sem repetir textos literais; sem DOM, sem `localStorage` e sem ler o relógio
    - _Requirements: 8.1, 8.2, 8.4, 8.6, 8.7, 9.2, 9.3, 9.4, 9.5, 9.6, 9.9_

  - [ ] 3.3 Escrever testes de `filtrarChamados` (filtros) em `src/domain/filtragem-chamados.test.js`
    - Rodam em Node (sem `@vitest-environment jsdom`), pois o domínio não usa DOM
    - `it.each` com listas fixas: um filtro de cada tipo devolve só os chamados correspondentes; dois filtros juntos; filtros inativos (`FILTROS_VAZIOS`, `undefined`, `{}`, `{ status: 'Inexistente' }`, `{ categoria: '' }`, `{ prioridade: null }`) devolvem todos na mesma ordem; lista vazia devolve lista vazia; resultado é lista nova
    - Teste obrigatório: o Requirement 8.1 exige arquivo de teste ao lado de cada módulo novo do domínio
    - _Requirements: 8.1, 8.2, 8.4, 9.2, 9.3, 9.4, 9.5, 9.6, 9.9, 17.1, 17.2_

  - [ ] 3.4 Ponto de commit: `feat: filtra por status, categoria e prioridade`
    - Rodar `npm run format && npm run lint && npm test`
    - Arquivos que entram: `src/domain/filtragem-chamados.js` e `src/domain/filtragem-chamados.test.js`
    - Parar e avisar a autora para commitar; o agente não executa Git
    - _Requirements: 9.2, 9.3, 9.4_

  - [ ] 3.5 Criar `src/domain/normalizar-texto.js` e acrescentar a busca por texto a `filtrarChamados`
    - `normalizarTexto(texto)`: decompõe em NFD, remove marcas `\p{M}`, converte para minúsculas; valor que não é texto vira `''`; idempotente
    - Busca: termo sem espaços nas pontas, normalizado, procurado com `String.prototype.includes` no título e na descrição normalizados; sem `RegExp`, então `. * ( [ \` são literais; termo vazio ou só espaços não filtra; combinada com os filtros por interseção; o texto exibido não muda
    - _Requirements: 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 8.6_

  - [ ] 3.6 Escrever testes de `normalizarTexto` e da busca
    - Em `src/domain/normalizar-texto.test.js`: **Property 6: Normalização de texto ignora caixa e acento e é idempotente**, com `it.each` (`'Conexão'`, `'ÚLTIMO'`, `'réde'`, `'ação'`, `'Ça va'`, `''`, `'abc'` e entradas `undefined`, `null`, `5` devolvendo `''`)
    - Em `src/domain/filtragem-chamados.test.js`: **Property 9: Busca ignora caixa e acento nos dois sentidos, procura só em título e descrição e trata especiais como literal**, com `it.each` nos pares `('conexao', 'Conexão')`, `('ÚLTIMO', 'ultimo')`, `('rede', 'Réde')`, `('REDE', 'rede')`, `('rede', 'REDE')`, nos campos título e descrição; termos especiais `'.'`, `'*'`, `'('`, `'['`, `'\\'`, `'a.c'`, `'+'` sem lançar erro (`'.'` não encontra `'abc'`); termo só presente em solicitante, responsável ou categoria não encontra; espaços nas pontas ignorados; termos inativos (`''`, `'   '`, `'\t'`, `undefined`) não excluem ninguém
    - Testes obrigatórios (Requirements 8.1 e 17.10)
    - **Validates: Requirements 10.2, 10.3, 10.4, 10.5, 10.7**
    - _Requirements: 8.1, 10.2, 10.3, 10.4, 10.5, 10.7, 17.2, 17.10_

  - [ ] 3.7 Ponto de commit: `feat: adiciona busca por texto`
    - Rodar `npm run format && npm run lint && npm test`
    - Arquivos que entram: `src/domain/normalizar-texto.js`, `src/domain/normalizar-texto.test.js`, `src/domain/filtragem-chamados.js` e `src/domain/filtragem-chamados.test.js`
    - Parar e avisar a autora para commitar; o agente não executa Git
    - _Requirements: 10.2, 10.3_

  - [ ] 3.8 Criar `src/domain/ordenacao-chamados.js` com `Ordenacao` e `ordenarChamados`
    - `Ordenacao = { MAIS_ANTIGO_PRIMEIRO: 'maisAntigoPrimeiro', MAIS_RECENTE_PRIMEIRO: 'maisRecentePrimeiro' }`
    - `ordenarChamados(chamados, ordenacao)` pura: lista nova; prioridade primeiro (ranking derivado da posição em `PRIORIDADES`, Crítica sempre no topo; prioridade fora de `PRIORIDADES` depois das válidas); depois `dataCriacao` (não `dataAtualizacao`), data inválida depois das válidas sem entrar na subtração; empates mantêm a ordem recebida; `Ordenacao` ausente ou desconhecida usa `MAIS_ANTIGO_PRIMEIRO`, sem lançar erro
    - Comentar o comparador passo a passo, para a autora explicar
    - _Requirements: 8.1, 8.3, 8.4, 8.5, 8.6, 8.7, 8.8, 11.2, 11.3, 11.4, 11.5, 11.7, 11.8_

  - [ ] 3.9 Escrever testes de `ordenarChamados` em `src/domain/ordenacao-chamados.test.js`
    - **Property 10: Ordenação por prioridade, data e estabilidade**
    - `it.each` cruzando as ordenações `[MAIS_ANTIGO_PRIMEIRO, MAIS_RECENTE_PRIMEIRO, 'invalida', undefined]` com listas fixas (todas as prioridades misturadas, vários Críticos, empates de prioridade e data, prioridades inválidas, datas inválidas, lista vazia, um elemento): Críticos antes dos demais, prioridade nunca piora, datas crescem ou decrescem dentro da prioridade, estabilidade nos empates, prioridade inválida por último, `dataCriacao` e não `dataAtualizacao`, mesmos ids sem omitir nem duplicar, idempotência
    - Testes obrigatórios (Requirements 8.1 e 17.11)
    - **Validates: Requirements 8.5, 8.8, 11.2, 11.3, 11.4, 11.5, 11.7, 11.8**
    - _Requirements: 8.1, 8.5, 8.8, 11.2, 11.3, 11.4, 11.5, 11.7, 11.8, 17.2, 17.11_

  - [ ] 3.10 Ponto de commit: `feat: ordena críticos no topo`
    - Rodar `npm run format && npm run lint && npm test`
    - Arquivos que entram: `src/domain/ordenacao-chamados.js` e `src/domain/ordenacao-chamados.test.js`
    - Parar e avisar a autora para commitar; o agente não executa Git
    - _Requirements: 11.2, 11.4_

  - [ ] 3.11 Escrever teste parametrizado da Property 7 (filtros combinados)
    - **Property 7: Filtros combinados equivalem à interseção e não dependem da ordem**
    - Em `src/domain/filtragem-chamados.test.js`, `it.each` com combinações fixas (só status, só categoria, só prioridade, cada par, os três) sobre uma lista fixa que cobre todos os valores: o resultado é a interseção dos resultados individuais, na ordem recebida; aplicar os filtros em sequência em qualquer ordem dá o mesmo resultado; filtros mais termo de busca dão a interseção dos dois resultados, qualquer que seja o critério aplicado primeiro
    - Teste obrigatório (Requirement 17.10: filtros combinados e busca combinada com filtros)
    - **Validates: Requirements 9.2, 9.3, 9.4, 9.6, 10.6**
    - _Requirements: 9.6, 10.6, 17.2, 17.10_

  - [ ]* 3.12 Escrever teste parametrizado da Property 8 (filtro ou busca inativos)
    - **Property 8: Filtro ou busca inativos não excluem ninguém**
    - `it.each` com filtros inativos (`FILTROS_VAZIOS`, `undefined`, `{}`, `{ status: 'Inexistente' }`, `{ categoria: '' }`, `{ prioridade: null }`) combinados com termos inativos (`''`, `'   '`, `'\t'`, `undefined`): todos os chamados, na mesma ordem, em lista nova; lista vazia devolve lista vazia
    - **Validates: Requirements 8.4, 9.5, 9.9, 10.5**
    - _Requirements: 8.4, 9.5, 9.9, 10.5, 17.2_

  - [ ]* 3.13 Escrever teste parametrizado da Property 11 (pureza)
    - **Property 11: Filtrar e ordenar são puras**
    - `it.each` com casos fixos (filtros e busca ativos, sem filtros, lista vazia): cópia profunda antes e depois igual para lista, chamados e filtros; resultado diferente por identidade; duas chamadas com as mesmas entradas dão resultados iguais
    - **Validates: Requirements 8.2, 8.3, 8.4, 8.6**
    - _Requirements: 8.2, 8.3, 8.4, 8.6, 17.2_

  - [ ] 3.14 Ponto de commit: `test: cobre filtros combinados`
    - Rodar `npm run format && npm run lint && npm test`
    - Arquivos que entram: `src/domain/filtragem-chamados.test.js` e `src/domain/ordenacao-chamados.test.js` (apenas os testes das tarefas 3.11 a 3.13)
    - Parar e avisar a autora para commitar; o agente não executa Git
    - _Requirements: 17.10, 17.11_

  - [ ] 3.15 Criar `src/components/barra-controles.js` com `criarBarraControles`
    - `<div role="search">` (sem `<form>`) com selects de Status ("Todos"), Categoria ("Todas") e Prioridade ("Todas"), cada um com `<label for>` e opção `value=""` inicial seguida das constantes do domínio; campo `<input type="search">` com label; seletor de ordenação com "Mais antigo primeiro" (padrão) e "Mais recente primeiro" e label
    - A cada mudança (`change` e `input`) chamar `aoMudar` com um objeto novo de `EstadoLista`; a barra é criada uma vez e nunca recriada
    - _Requirements: 9.1, 9.8, 10.1, 10.8, 11.1, 16.4_

  - [ ]* 3.16 Escrever testes de exemplo em `src/components/barra-controles.test.js`
    - Opções e labels de cada controle, estado inicial em "Todos"/"Todas" e "Mais antigo primeiro", `aoMudar` recebe o estado novo a cada mudança, Enter no campo de busca não envia nada
    - _Requirements: 9.1, 9.8, 10.1, 10.8, 11.1, 17.1_

  - [ ] 3.17 Integrar filtros, busca e ordenação em `src/pages/pagina-lista.js`
    - Guardar `estado` (`EstadoLista` inicial: `FILTROS_VAZIOS`, `''`, `Ordenacao.MAIS_ANTIGO_PRIMEIRO`) e `chamadosLidos` em variáveis locais; a cada `aoMudar` aplicar `filtrarChamados` e depois `ordenarChamados` e substituir só a região de resultados com `replaceChildren`, sem reler o repositório e sem recriar a barra
    - Mensagens: "Nenhum chamado cadastrado." com link para `#/novo` (repositório vazio) e "Nenhum chamado corresponde aos filtros." (filtragem vazia, mantendo filtros e texto digitado); no erro de leitura a barra não é exibida
    - Acrescentar em `src/styles/componentes.css` os estilos da barra de controles
    - _Requirements: 5.1, 5.2, 5.3, 5.5, 9.7, 9.8, 10.8, 11.6_

  - [ ]* 3.18 Escrever teste parametrizado da Property 12 em `src/pages/pagina-lista.test.js`
    - **Property 12: A lista exibida corresponde ao estado e é lida uma vez**
    - `it.each` com roteiros fixos (mudar status; mudar categoria; digitar termo; mudar ordenação; voltar tudo para "Todos"; combinar filtros sem resultado): cards iguais a `ordenarChamados(filtrarChamados(lidos, filtros, termo), ordenacao)` na mesma ordem, contador igual ao número de cards, `listarTodos` chamado 1 vez no total, campo de busca mantém o mesmo elemento e o texto digitado, mensagens de vazio só nos casos corretos
    - **Validates: Requirements 5.1, 5.2, 5.3, 5.5, 9.7, 10.8, 11.6**
    - _Requirements: 5.1, 5.2, 5.3, 5.5, 9.7, 10.8, 11.6, 17.2, 17.4_

  - [ ] 3.19 **[commit extra]** Ponto de commit: `feat: adiciona filtros e busca à página de lista`
    - Rodar `npm run format && npm run lint && npm test`
    - Arquivos que entram: `src/components/barra-controles.js`, `src/components/barra-controles.test.js` (se escrito), `src/pages/pagina-lista.js`, `src/pages/pagina-lista.test.js` (se alterado) e `src/styles/componentes.css`
    - Parar e avisar a autora para commitar; o agente não executa Git
    - _Requirements: 9.1, 9.7, 11.6_

  - [ ] 3.20 Checkpoint: bloco do PR 10 concluído
    - Rodar, nesta ordem, `npm run format`, `npm run lint` e `npm test`, e corrigir o que falhar
    - Lembrar a autora do próximo passo: `git push -u origin feat/filtros-ordenacao`, abrir o PR com `Closes #N`, esperar o CI ficar verde, **não mergear antes de revisar** (o agente nunca faz merge) e, depois do merge feito por ela, atualizar a `main` e anotar em `docs/uso-de-ia.md`
    - Informar que o próximo bloco é o PR 11, branch `feat/detalhe-chamado`
    - Ensure all tests pass, ask the user if questions arise.
    - _Requirements: 17.9_

- [ ] 4. PR 11: detalhe e ações de status (branch `feat/detalhe-chamado`)
  - [ ] 4.1 Lembrete: a autora cria a branch `feat/detalhe-chamado` a partir da `main` atualizada
    - Confirmar que o PR 10 foi mergeado por ela; então `git switch main`, `git pull` e `git switch -c feat/detalhe-chamado`; o agente não executa Git
    - Lembrar que a issue correspondente deve ir para "Doing"
    - _Requirements: 17.9_

  - [ ] 4.2 Criar `src/components/detalhe-chamado.js` com `criarDetalheChamado`
    - Título, descrição (elemento com a classe `texto-multilinha`, sem `<br>`), categoria, badges de prioridade e status, solicitante, responsável (`"Sem responsável"` quando `null`), datas de criação e atualização com `formatarDataHora` (`"Data indisponível"` quando inválida) e "Comentários: N" (N = `comentarios.length`, 0 se não for lista)
    - Sem campo nem botão de comentar (comentários são da Spec C)
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.8, 12.9, 15.1_

  - [ ] 4.3 Criar `src/pages/pagina-detalhe.js` (leitura e exibição) e registrá-la no roteador
    - `criarPaginaDetalhe(dependencias, id)`: ler `repositorio.buscarPorId(id)` uma vez em `try/catch`; `null` mostra "Chamado não encontrado."; erro mostra `<p role="alert">Não foi possível carregar o chamado. Tente novamente.</p>`; nos dois casos sem dados e sem ações; link para `#/` em qualquer resultado
    - Regiões `regiaoDetalhe`, `regiaoAcoes` e `regiaoAvisos`; as ações entram na tarefa 4.7
    - Em `src/pages/roteador.js`, a rota `detalhe` passa a criar a página com o id decodificado
    - Acrescentar em `src/styles/paginas.css` os estilos do detalhe
    - _Requirements: 12.1, 12.5, 12.6, 12.7, 1.3_

  - [ ]* 4.4 Escrever testes do detalhe e da página em `src/components/detalhe-chamado.test.js` e `src/pages/pagina-detalhe.test.js`
    - **Property 5: Texto de usuário é sempre literal** (parte do detalhe): `it.each` com as cargas fixas em título e descrição, sem elementos criados, classe `texto-multilinha` na descrição
    - **Property 3** (parte do detalhe): data de criação e de atualização formatadas, e `"Data indisponível"` com data inválida mantendo os demais campos
    - Exemplos: responsável `null`, contagem de comentários e ausência de campo ou botão de comentar, `buscarPorId` devolve `null`, `buscarPorId` lança erro em `role="alert"`, link para a lista nos três resultados
    - **Validates: Requirements 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7, 12.8, 12.9, 15.3**
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7, 12.8, 12.9, 17.2, 17.4_

  - [ ] 4.5 Ponto de commit: `feat: cria página de detalhe`
    - Rodar `npm run format && npm run lint && npm test`
    - Arquivos que entram: `src/components/detalhe-chamado.js`, `src/pages/pagina-detalhe.js`, `src/pages/roteador.js`, `src/styles/paginas.css` e os testes `*.test.js` correspondentes (se escritos)
    - Parar e avisar a autora para commitar; o agente não executa Git
    - _Requirements: 12.1, 12.5_

  - [ ] 4.6 Criar `src/components/acoes-status.js` com `ACOES_DE_STATUS`, `definirAcoesVisiveis` e `criarAcoesStatus`
    - Tabela `ACOES_DE_STATUS` conforme o design: Assumir (`Acao.ASSUMIR`, Aberto, `assumirChamado`), Avançar status (`Acao.MUDAR_STATUS`, Em andamento, `mudarStatus` para Resolvido), Reabrir (`Acao.MUDAR_STATUS`, Resolvido, `reabrirChamado`) e Fechar (`Acao.FECHAR`, Resolvido, `mudarStatus` para Fechado)
    - `definirAcoesVisiveis(status, podeExecutar)`: status igual a `statusExigido` e `podeExecutar(acaoDePermissao)`, sem regra de permissão própria; Fechado ou desconhecido devolve lista vazia
    - `criarAcoesStatus({ chamado, podeExecutar, aoAcionar })`: `<button type="button" data-acao="<id>">` por ação visível e, para Fechado, a mensagem "Um chamado Fechado é definitivo e não pode mais ser alterado."; não chama o domínio
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 13.12_

  - [ ] 4.7 Ligar as ações em `src/pages/pagina-detalhe.js`
    - `aoAcionar(descritor)`: limpar `regiaoAvisos`; ler `obterDataAtual()` uma vez por clique; chamar `descritor.executar(chamadoAtual, usuarioAtual, perfilAtual, dataAtual)` uma vez
    - `sucesso: false`: um único `<p role="alert">` com o `motivo` do domínio, sem chamar `atualizar`
    - `sucesso: true`: `chamadoAtual = repositorio.atualizar(resultado.chamado)` em `try/catch`; erro mostra "Não foi possível gravar a alteração do chamado. Tente novamente." em `role="alert"` e mantém os valores; sucesso redesenha `regiaoDetalhe` e `regiaoAcoes`, sem nenhum `role="alert"` restante
    - Assinar `sessao.aoMudarUsuario` para redesenhar só `regiaoAcoes` e limpar avisos; `destruir` cancela a assinatura
    - Em `src/styles/componentes.css`, estilos dos botões de ação
    - _Requirements: 13.7, 13.8, 13.9, 13.10, 13.11, 13.13, 14.1, 14.2, 14.3, 14.4, 14.5, 14.6, 14.7, 14.9_

  - [ ]* 4.8 Escrever teste parametrizado da Property 14 em `src/components/acoes-status.test.js`
    - **Property 14: Ações visíveis dependem só do status e de `podeExecutar`**
    - `it.each` cruzando `Object.values(Status)` (mais um status desconhecido) com os 4 usuários de `LISTA_DE_USUARIOS`: Assumir só em Aberto, Avançar status só em Em andamento, Reabrir e Fechar só em Resolvido, nenhuma em Fechado (com a mensagem de chamado definitivo); botão ausente quando `podeExecutar` devolve falso; com `podeExecutar` que só libera `Acao.FECHAR`, só Fechar aparece em Resolvido
    - **Validates: Requirements 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 13.12**
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 13.12, 17.2_

  - [ ]* 4.9 Escrever teste parametrizado da Property 15 em `src/pages/pagina-detalhe.test.js`
    - **Property 15: Cada botão chama a função de domínio certa uma vez e grava o resultado**
    - `it.each` com as 4 ações (status de partida correspondente, Atendente, data fixa): `obterDataAtual` 1 vez, função de domínio da tabela 1 vez com os argumentos corretos (espiões com `vi.fn` envolvendo o domínio), `atualizar` 1 vez com o Chamado devolvido, tela mostra novo status, responsável e data de atualização, nenhum `role="alert"`, e a lista aberta depois mostra o mesmo status e responsável
    - **Validates: Requirements 13.7, 13.8, 13.9, 13.10, 13.13, 14.1, 14.2, 14.7, 14.8**
    - _Requirements: 13.7, 13.8, 13.9, 13.10, 13.13, 14.1, 14.2, 14.7, 14.8, 17.2, 17.5_

  - [ ]* 4.10 Escrever teste parametrizado da Property 16 em `src/pages/pagina-detalhe.test.js`
    - **Property 16: Recusa do domínio ou falha de gravação não altera nada e mantém os botões**
    - `it.each` com cenários fixos (Avançar status em Em andamento sem comentários, que exibe o motivo real do domínio, comportamento esperado até a Spec C; recusa simulada com motivo conhecido; `atualizar` que lança erro): exatamente um `role="alert"` com o motivo caractere por caractere ou a mensagem de gravação, `atualizar` não chamado quando o domínio recusa, status, responsável e data de atualização inalterados na tela e no repositório, botões ainda disponíveis
    - **Validates: Requirements 14.3, 14.4, 14.5, 14.6, 14.9**
    - _Requirements: 14.3, 14.4, 14.5, 14.6, 14.9, 17.2_

  - [ ]* 4.11 Escrever testes de exemplo das ações e da troca de usuário
    - Em `src/components/acoes-status.test.js` e `src/pages/pagina-detalhe.test.js`: clicar chama `aoAcionar` com o descritor certo sem chamar o domínio, mensagem de Fechado, troca de usuário (Atendente para Solicitante e o inverso) atualiza só os botões e limpa avisos, `destruir` cancela a assinatura
    - _Requirements: 13.5, 13.11, 13.12, 17.1_

  - [ ]* 4.12 Estender o teste da Property 18 e da Property 17 para todas as rotas
    - Em `src/pages/roteador.test.js` e `src/pages/aplicacao.test.js`
    - **Property 18: Trocar de página cancela as inscrições da página anterior**
    - `it.each` com navegações fixas (lista para detalhe, detalhe para lista, detalhe para novo, novo para rota inválida): ouvintes de `aoMudarUsuario` igual ao da casca mais o da página atual, trocar de usuário não atualiza páginas removidas, `#app` com uma casca e um `<main>` com exatamente um filho de página
    - **Property 17: Mensagem de perfil acompanha o usuário atual** em cada rota (`#/`, `#/novo`, detalhe, rota inválida)
    - **Validates: Requirements 1.4, 2.4, 2.6, 2.7, 13.11**
    - _Requirements: 1.4, 2.4, 2.6, 2.7, 13.11, 17.2_

  - [ ] 4.13 Ponto de commit: `feat: adiciona ações de status`
    - Rodar `npm run format && npm run lint && npm test`
    - Arquivos que entram: `src/components/acoes-status.js`, `src/pages/pagina-detalhe.js`, `src/styles/componentes.css` e os testes `*.test.js` das tarefas 4.8 a 4.12 (se escritos)
    - Parar e avisar a autora para commitar; o agente não executa Git
    - _Requirements: 13.7, 14.1_

  - [ ] 4.14 Verificação manual dos critérios sem teste automático (feita pela autora no navegador, com `npm run dev` rodado por ela)
    - Contraste (16.2): conferir no inspetor do navegador os pares da tabela de contraste do design (texto, links, botões, cabeçalho, erro, borda de campo, os 8 badges); se algum ficar abaixo de 4,5:1 (texto) ou 3:1 (bordas e foco), ajustar o token em `src/styles/tokens.css`
    - Teclado (16.3, 16.7): percorrer `#/`, `#/novo`, um detalhe e uma rota inválida só com Tab, Shift+Tab, Enter e Espaço; confirmar ordem visual de leitura, ausência de armadilha de foco e indicador de foco visível com contorno de ao menos 2 px
    - Estados (16.9): conferir que erro de validação, alerta de recusa e mensagem de Fechado aparecem em texto, e que nenhum controle fica só desabilitado sem texto
    - Sem `style` inline (16.1): busca por `style=` e `.style` em `src/components` e `src/pages` retorna 0 ocorrências
    - Segurança (15.2): `npm run lint` continua rejeitando `innerHTML` (ver tarefa 1.13)
    - Registrar o resultado na descrição do PR; correções de CSS entram em commit extra `fix: ajusta contraste de cores` com `src/styles/tokens.css`, feito pela autora
    - _Requirements: 15.2, 16.1, 16.2, 16.3, 16.7, 16.9_

  - [ ] 4.15 Checkpoint: bloco do PR 11 concluído
    - Rodar, nesta ordem, `npm run format`, `npm run lint` e `npm test`, e corrigir o que falhar
    - Lembrar a autora do próximo passo: `git push -u origin feat/detalhe-chamado`, abrir o PR com `Closes #N`, esperar o CI ficar verde, **não mergear antes de revisar** (o agente nunca faz merge) e, depois do merge feito por ela, atualizar a `main` e anotar em `docs/uso-de-ia.md` o que foi mudado ou recusado
    - Informar que a spec `interface` termina aqui; comentários, resumo (dashboard) e alerta de chamado parado pertencem à Spec C
    - Ensure all tests pass, ask the user if questions arise.
    - _Requirements: 17.9_

## Notes

- Tarefas marcadas com `*` são opcionais (testes) e podem ser puladas para um MVP mais rápido. Os testes de `src/domain` das tarefas 3.3, 3.6, 3.9 e 3.11 são obrigatórios: o Requirement 8.1 exige arquivo de teste ao lado de cada módulo novo do domínio e o Requirement 17.10 e o 17.11 listam casos obrigatórios. Se os testes opcionais forem pulados, os Requirements 17.1 e 17.2 só são atendidos parcialmente.
- **Resolver sem comentário é recusado até a Spec C.** Esta spec não oferece como comentar. Por isso "Avançar status" em um chamado Em andamento sem comentários é recusado pelo domínio e a mensagem aparece na tela. Esse comportamento é esperado e coberto pela Property 16.
- Fora do escopo desta spec (Spec C): adicionar e listar comentários, resumo (dashboard) e alerta de chamado parado.
- Nenhuma dependência além do `jsdom`. Se um PR exigir outra, registrar a justificativa e esperar a confirmação da autora (Requirement 17.7).
- O agente não executa `git add`, `git commit`, `git push`, `gh pr create` nem merge. A autora cria as branches, faz os commits, abre os PRs e faz os merges.
- Commits extras (fora da seção 7 do plano): `chore: adiciona jsdom e auxiliares de teste`, `feat: cria helpers de elemento, data e rotas`, `chore: proíbe innerHTML nos componentes`, `feat: cria seletor de usuário e casca` e `feat: adiciona filtros e busca à página de lista`. No PR 8 o commit dos badges vem antes do commit do card, porque o card usa os badges.
- Nos PRs 8 a 10, as rotas `novo` e `detalhe` ainda não têm página e caem em "não encontrada" até os PRs 9 e 11 as registrarem no roteador.
- A escolha do `it.each` com listas fixas no lugar de uma biblioteca de propriedades repete a decisão da spec `dominio-e-dados`; vale anotá-la em `docs/uso-de-ia.md`.


## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["1.3"] },
    { "id": 3, "tasks": ["1.4"] },
    { "id": 4, "tasks": ["1.5"] },
    { "id": 5, "tasks": ["1.6"] },
    { "id": 6, "tasks": ["1.7"] },
    { "id": 7, "tasks": ["1.8"] },
    { "id": 8, "tasks": ["1.9"] },
    { "id": 9, "tasks": ["1.10"] },
    { "id": 10, "tasks": ["1.11"] },
    { "id": 11, "tasks": ["1.12"] },
    { "id": 12, "tasks": ["1.13"] },
    { "id": 13, "tasks": ["1.14"] },
    { "id": 14, "tasks": ["1.15"] },
    { "id": 15, "tasks": ["1.16"] },
    { "id": 16, "tasks": ["1.17"] },
    { "id": 17, "tasks": ["1.18"] },
    { "id": 18, "tasks": ["1.19"] },
    { "id": 19, "tasks": ["1.20"] },
    { "id": 20, "tasks": ["1.21"] },
    { "id": 21, "tasks": ["1.22"] },
    { "id": 22, "tasks": ["1.23"] },
    { "id": 23, "tasks": ["1.24"] },
    { "id": 24, "tasks": ["1.25"] },
    { "id": 25, "tasks": ["1.26"] },
    { "id": 26, "tasks": ["1.27"] },
    { "id": 27, "tasks": ["1.28"] },
    { "id": 28, "tasks": ["1.29"] },
    { "id": 29, "tasks": ["1.30"] },
    { "id": 30, "tasks": ["1.31"] },
    { "id": 31, "tasks": ["1.32"] },
    { "id": 32, "tasks": ["1.33"] },
    { "id": 33, "tasks": ["1.34"] },
    { "id": 34, "tasks": ["1.35"] },
    { "id": 35, "tasks": ["1.36"] },
    { "id": 36, "tasks": ["2.1"] },
    { "id": 37, "tasks": ["2.2"] },
    { "id": 38, "tasks": ["2.3"] },
    { "id": 39, "tasks": ["2.4"] },
    { "id": 40, "tasks": ["2.5"] },
    { "id": 41, "tasks": ["2.6"] },
    { "id": 42, "tasks": ["2.7"] },
    { "id": 43, "tasks": ["2.8"] },
    { "id": 44, "tasks": ["2.9"] },
    { "id": 45, "tasks": ["3.1"] },
    { "id": 46, "tasks": ["3.2"] },
    { "id": 47, "tasks": ["3.3"] },
    { "id": 48, "tasks": ["3.4"] },
    { "id": 49, "tasks": ["3.5"] },
    { "id": 50, "tasks": ["3.6"] },
    { "id": 51, "tasks": ["3.7"] },
    { "id": 52, "tasks": ["3.8"] },
    { "id": 53, "tasks": ["3.9"] },
    { "id": 54, "tasks": ["3.10"] },
    { "id": 55, "tasks": ["3.11"] },
    { "id": 56, "tasks": ["3.12"] },
    { "id": 57, "tasks": ["3.13"] },
    { "id": 58, "tasks": ["3.14"] },
    { "id": 59, "tasks": ["3.15"] },
    { "id": 60, "tasks": ["3.16"] },
    { "id": 61, "tasks": ["3.17"] },
    { "id": 62, "tasks": ["3.18"] },
    { "id": 63, "tasks": ["3.19"] },
    { "id": 64, "tasks": ["4.1"] },
    { "id": 65, "tasks": ["4.2"] },
    { "id": 66, "tasks": ["4.3"] },
    { "id": 67, "tasks": ["4.4"] },
    { "id": 68, "tasks": ["4.5"] },
    { "id": 69, "tasks": ["4.6"] },
    { "id": 70, "tasks": ["4.7"] },
    { "id": 71, "tasks": ["4.8"] },
    { "id": 72, "tasks": ["4.9"] },
    { "id": 73, "tasks": ["4.10"] },
    { "id": 74, "tasks": ["4.11"] },
    { "id": 75, "tasks": ["4.12"] },
    { "id": 76, "tasks": ["4.13"] },
    { "id": 77, "tasks": ["4.14"] }
  ]
}
```
