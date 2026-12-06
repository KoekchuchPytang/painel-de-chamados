# Documento de Design

## Overview

Esta spec implementa a interface do Painel de Chamados (PRs 8 a 11 do plano, seção 7). Ela consome, sem alterar, o domínio, o repositório e a sessão entregues pela spec `dominio-e-dados`. Não há framework de UI: cada componente é uma função que recebe dados e devolve um elemento DOM, e cada página compõe componentes.

O resultado, por PR:

- **PR 8** (`feat/lista-chamados`): helper de elementos, formatação de datas, badges, card, lista, seletor de usuário, casca da aplicação (header, nav, main), roteamento por hash, página de lista (ainda sem filtros), página "não encontrada" e ligação em `src/main.js`.
- **PR 9** (`feat/novo-chamado`): formulário de novo chamado e página `#/novo`, com erros de validação por campo.
- **PR 10** (`feat/filtros-ordenacao`): `normalizar-texto.js`, `filtragem-chamados.js` e `ordenacao-chamados.js` em `src/domain` (puras e testadas), barra de controles e integração na página de lista.
- **PR 11** (`feat/detalhe-chamado`): página de detalhe e ações Assumir, Avançar status, Reabrir e Fechar.

Regras de negócio não mudam. O código lido e confirmado antes deste design:

- `src/domain/constantes.js` exporta `Perfil`, `Status`, `ORDEM_STATUS`, `CATEGORIAS`, `PRIORIDADES` e `Acao` (`ASSUMIR: 'assumir'`, `MUDAR_STATUS: 'mudarStatus'`, `FECHAR: 'fechar'`).
- `criarChamado(dados, dataAtual)` devolve `{ sucesso: true, chamado }` (com `id: null`) ou `{ sucesso: false, erros: [{ campo, mensagem }] }`. Erros de data usam `campo: 'dataAtual'`.
- `mudarStatus(chamado, statusDestino, perfil, dataAtual)`, `reabrirChamado(chamado, perfil, dataAtual)` e `assumirChamado(chamado, usuario, dataAtual)` devolvem `{ sucesso: true, chamado }` ou `{ sucesso: false, motivo }`. Lançam `Error` apenas se `dataAtual` for inválida.
- `permiteAcao(perfil, acao)` só devolve `true` para o Atendente.
- `criarSessao(armazenamento)` devolve `obterUsuarioAtual`, `obterPerfilAtual`, `podeExecutar(acao)`, `selecionarUsuario(nome)` e `aoMudarUsuario(ouvinte)` (que devolve a função de cancelar). `LISTA_DE_USUARIOS` tem Ana e Beatriz (Solicitantes), Carlos e Diego (Atendentes).
- `criarRepositorioChamadosLocalStorage(armazenamento)` devolve `listarTodos`, `buscarPorId`, `salvar` e `atualizar`. `salvar` recebe o Chamado com `id: null` e devolve o Chamado com o id (UUID). Todas as operações podem lançar `Error`.
- `index.html` já tem `<html lang="pt-BR">` e `<div id="app">`. `src/main.js` hoje só escreve um texto em `#app`.

## Architecture

```mermaid
flowchart TD
    main[src/main.js] --> aplicacao[pages/aplicacao.js]
    aplicacao --> casca[components/casca.js]
    aplicacao --> roteador[pages/roteador.js]
    roteador --> rotas[components/rotas.js - interpretarHash]
    roteador --> paginas[pages/pagina-*.js]
    casca --> seletor[components/seletor-usuario.js]

    paginas --> componentes[components/*.js]
    componentes --> elemento[components/elemento.js - criarElemento]
    componentes --> formatacao[components/formatacao.js]

    paginas --> dominio[src/domain]
    componentes --> dominio
    dominio --> filtragem[filtragem-chamados.js]
    dominio --> ordenacao[ordenacao-chamados.js]
    filtragem --> normalizar[normalizar-texto.js]

    paginas -. recebe por parametro .-> repo[(RepositorioChamados)]
    paginas -. recebe por parametro .-> sessao[(Sessao)]
    casca -. recebe por parametro .-> sessao
    main -. cria instancias reais .-> repo
    main -. cria instancias reais .-> sessao
```

Regras de dependência:

- `src/components` e `src/pages` importam de `src/domain`. `src/domain` não importa nada de `components`, `pages`, `services` ou `session` e não usa DOM nem `localStorage`. Os módulos novos de filtragem e ordenação seguem a mesma regra.
- Dados de Chamados só passam pelo objeto `repositorio` recebido por parâmetro. Nenhum arquivo de `components`, `pages` ou `main.js` chama `localStorage` diretamente para Chamados.
- O usuário atual só passa pelo objeto `sessao` recebido por parâmetro.
- Só `src/main.js` cria as instâncias reais (`criarRepositorioChamadosLocalStorage()` e `criarSessao()`). Páginas e componentes nunca as criam, o que permite testá-los com armazenamento em memória.
- Páginas e componentes não leem o relógio. Recebem `obterDataAtual` (função) e só a chamam no momento da ação do usuário.
- `src/components` e `src/pages` podem importar `src/services` e `src/session` apenas como tipos JSDoc (`import('...')`), nunca como valores.

### Fluxo de uma ação de status

```mermaid
sequenceDiagram
    participant U as Usuário
    participant P as pagina-detalhe
    participant D as Domínio
    participant R as Repositório
    U->>P: clica em "Avançar status"
    P->>P: dataAtual = obterDataAtual()
    P->>D: mudarStatus(chamado, RESOLVIDO, perfil, dataAtual)
    alt sucesso false
        D-->>P: { sucesso: false, motivo }
        P->>U: exibe motivo em role="alert" (sem chamar atualizar)
    else sucesso true
        D-->>P: { sucesso: true, chamado }
        P->>R: atualizar(chamado)
        alt atualizar lança erro
            R-->>P: Error
            P->>U: exibe mensagem de falha em role="alert"
        else gravou
            R-->>P: chamado gravado
            P->>U: atualiza detalhes e botões, remove alertas
        end
    end
```

## Components and Interfaces

### Estrutura de arquivos por PR

Os testes ficam ao lado do módulo, como em `structure.md`. Arquivos de componentes e páginas têm o comentário `// @vitest-environment jsdom` na primeira linha do teste.

```
src/
├── main.js                                  # PR 8 (alterado) — liga tudo
├── styles/                                  # PR 8 em diante
│   ├── tokens.css                           # cores, espaçamentos, foco
│   ├── base.css                             # reset leve, tipografia, links, formulários, foco
│   ├── componentes.css                      # badge, card, lista, barra de controles, ações
│   └── paginas.css                          # layout da casca e das páginas
├── testes/
│   └── auxiliares.js                        # PR 8 — armazenamento em memória e fábrica de Chamado para testes
├── components/
│   ├── elemento.js / elemento.test.js       # PR 8 — criarElemento
│   ├── rotas.js / rotas.test.js             # PR 8 — interpretarHash, montarHashDetalhe, HASH_LISTA, HASH_NOVO
│   ├── formatacao.js / formatacao.test.js   # PR 8 — formatarDataHora
│   ├── badges.js / badges.test.js           # PR 8 — criarBadgeStatus, criarBadgePrioridade
│   ├── card-chamado.js / .test.js           # PR 8 — criarCardChamado
│   ├── lista-chamados.js / .test.js         # PR 8 — criarListaChamados
│   ├── seletor-usuario.js / .test.js        # PR 8 — criarSeletorUsuario
│   ├── casca.js / casca.test.js             # PR 8 — criarCasca
│   ├── formulario-novo-chamado.js / .test.js # PR 9 — criarFormularioNovoChamado
│   ├── barra-controles.js / .test.js        # PR 10 — criarBarraControles
│   ├── detalhe-chamado.js / .test.js        # PR 11 — criarDetalheChamado
│   └── acoes-status.js / .test.js           # PR 11 — ACOES_DE_STATUS, definirAcoesVisiveis, criarAcoesStatus
├── pages/
│   ├── roteador.js / roteador.test.js       # PR 8 — iniciarRoteador
│   ├── aplicacao.js / aplicacao.test.js     # PR 8 — montarAplicacao
│   ├── pagina-lista.js / .test.js           # PR 8 (sem filtros), PR 10 (filtros, busca, ordenação)
│   ├── pagina-nao-encontrada.js / .test.js  # PR 8
│   ├── pagina-novo.js / .test.js            # PR 9
│   └── pagina-detalhe.js / .test.js         # PR 11
└── domain/                                  # PR 10 — somente arquivos novos
    ├── normalizar-texto.js / .test.js
    ├── filtragem-chamados.js / .test.js
    └── ordenacao-chamados.js / .test.js
```

Arquivos existentes alterados:

- `package.json`: adiciona `jsdom` em `devDependencies` (única dependência nova, já aprovada). A versão é a que `npm install -D jsdom` resolver e fica registrada no `package-lock.json`.
- `eslint.config.js`: adiciona um bloco com `no-restricted-properties` (ver "Segurança contra XSS").
- `index.html`: **sem alteração**. Já declara `lang="pt-BR"` e `<div id="app">`. A spec só verifica isso em teste de exemplo.
- `vite.config.js`: **sem alteração**. O ambiente jsdom é escolhido por arquivo (ver decisão abaixo).
- `src/domain/*` existentes: **sem alteração**. `Ordenacao` fica em `ordenacao-chamados.js`, para não mexer em `constantes.js`.

**CSS em `src/styles/`, importado só por `main.js`.** Decisão: os arquivos ficam em uma pasta própria e são importados por `main.js` (`import './styles/tokens.css'` etc.). Motivos: os tokens de cor ficam em um único lugar, o que facilita conferir o contraste; os componentes não importam CSS, então os testes jsdom não dependem de processamento de CSS; e a autora explica o visual abrindo uma pasta. A alternativa (um CSS ao lado de cada componente) espalha as cores e obriga cada componente a importar o seu arquivo.

**Ambiente jsdom por arquivo, com `// @vitest-environment jsdom`.** Decisão: só os testes de `components` e `pages` usam jsdom. Os testes de `src/domain`, `src/services` e `src/session` continuam em Node, e por isso falhariam se um módulo de domínio passasse a usar `document` ou `window`. Isso reforça a regra "domínio sem DOM". A alternativa (configurar `test.environment: 'jsdom'` em `vite.config.js`) é mais curta, mas esconde essa proteção e deixa todos os testes mais lentos.

### Helper de elementos: `src/components/elemento.js`

```js
/**
 * Cria um elemento DOM sem nunca interpretar texto como HTML.
 * - `atributos`: mapa nome -> valor. `classe` vira `className`; `texto` vira `textContent`.
 *   Valores `null`, `undefined` e `false` são ignorados; `true` cria o atributo vazio.
 *   Nomes que começam com "on" lançam Error (manipuladores de evento só por addEventListener).
 * - `filhos`: lista de textos (viram nós de texto) ou de nós DOM já criados.
 *
 * @param {string} tag
 * @param {Record<string, string|number|boolean|null|undefined>} [atributos]
 * @param {Array<string|Node>} [filhos]
 * @returns {HTMLElement}
 */
export function criarElemento(tag, atributos = {}, filhos = []) {}
```

Todo texto vindo do usuário ou do repositório entra no DOM por este helper (`textContent` ou `createTextNode`). É a única porta de entrada de texto nos componentes.

### Formatação: `src/components/formatacao.js`

```js
export const TEXTO_DATA_INDISPONIVEL = 'Data indisponível';

/**
 * Formata uma data como "dd/mm/aaaa hh:mm" (locale pt-BR, 24 horas).
 * Monta o texto a partir das partes de Intl.DateTimeFormat (formatToParts), porque
 * a vírgula entre data e hora varia entre versões do ICU. Data inválida ou valor
 * que não é Date devolve "Data indisponível" e nunca lança erro.
 *
 * @param {unknown} data
 * @param {string} [fusoHorario] padrão: fuso do navegador. Os testes de formato passam 'UTC'.
 * @returns {string}
 */
export function formatarDataHora(data, fusoHorario) {}
```

Os testes do formato exato usam `fusoHorario: 'UTC'`. Os testes de card e detalhe montam o texto esperado com os getters locais da mesma `Date` (`getDate`, `getMonth`, `getHours`...), e por isso passam em qualquer fuso da máquina ou do CI.

### Badges: `src/components/badges.js`

```js
/**
 * Badge de status: <span class="badge badge-status-<x>">texto</span>.
 * O texto é o próprio valor de Status. Valor fora do domínio: só a classe "badge",
 * com o texto recebido (ou vazio para undefined, null e ''). Nunca lança.
 * @param {import('../domain/constantes.js').Status} status
 * @returns {HTMLElement}
 */
export function criarBadgeStatus(status) {}

/**
 * Badge de prioridade: <span class="badge badge-prioridade-<x>">texto</span>. Mesmas regras.
 * @param {import('../domain/constantes.js').Prioridade} prioridade
 * @returns {HTMLElement}
 */
export function criarBadgePrioridade(prioridade) {}
```

As classes vêm de dois mapas no próprio arquivo, com chaves calculadas a partir das constantes (`{ [Status.ABERTO]: 'badge-status-aberto', ... }`), sem repetir os textos de status. Há 4 classes distintas por tipo.

### Card: `src/components/card-chamado.js`

```js
/**
 * Resumo de um Chamado na lista.
 * Estrutura: <article class="card"> com <h3><a href="#/chamado/<id codificado>">título</a></h3>
 * e, cada um em um elemento próprio com `data-campo`: status (badge), prioridade (badge),
 * categoria, solicitante, responsavel ("Sem responsável" quando null) e dataCriacao.
 * @param {import('../domain/modelo-chamado.js').Chamado} chamado
 * @returns {HTMLElement}
 */
export function criarCardChamado(chamado) {}
```

O único link do card é o do título. O `href` usa `montarHashDetalhe(chamado.id)`, de `src/components/rotas.js`. A regra de dependência é `pages -> components -> domain`; por isso `montarHashDetalhe` e `interpretarHash` ficam em `components`, e `src/pages/roteador.js` importa de lá.

### Lista: `src/components/lista-chamados.js`

```js
/**
 * Lista de cards: <ul class="lista-chamados"> com um <li> por Chamado, na ordem recebida.
 * Não decide estados vazios; quem chama decide (ver pagina-lista).
 * @param {Chamado[]} chamados
 * @returns {HTMLElement}
 */
export function criarListaChamados(chamados) {}
```

### Seletor de usuário: `src/components/seletor-usuario.js`

```js
/**
 * Seletor do usuário atual. <div> com <label for="seletor-usuario">Usuário</label> e
 * <select id="seletor-usuario"> com uma <option> por usuário de LISTA_DE_USUARIOS
 * ("Nome (Perfil)"), na ordem da lista. A opção do usuário atual fica selecionada.
 * No evento `change`, chama sessao.selecionarUsuario(nome) uma vez.
 * Inscreve-se em sessao.aoMudarUsuario para manter o select igual à sessão.
 *
 * @param {{ sessao: Sessao }} parametros
 * @returns {{ elemento: HTMLElement, destruir: () => void }} destruir cancela a inscrição
 */
export function criarSeletorUsuario({ sessao }) {}
```

Sem campo de texto e sem senha.

### Casca: `src/components/casca.js`

```js
/**
 * Estrutura fixa da aplicação, presente em todas as rotas, inclusive "não encontrada":
 *   <header>  título, <nav> com links "Chamados" (#/) e "Novo chamado" (#/novo),
 *             seletor de usuário e mensagem de perfil
 *   <main id="conteudo">  área onde o roteador coloca a página
 * A mensagem de perfil ("Como Solicitante, você não pode assumir, mudar o status
 * nem fechar chamados.") existe somente enquanto sessao.obterPerfilAtual() === Perfil.SOLICITANTE
 * e é atualizada por aoMudarUsuario.
 *
 * @param {{ sessao: Sessao }} parametros
 * @returns {{ elemento: HTMLElement, areaPrincipal: HTMLElement, destruir: () => void }}
 */
export function criarCasca({ sessao }) {}
```

A casca tem exatamente um `<main>`. O `destruir` cancela a inscrição do seletor e a da mensagem de perfil.

### Formulário de novo chamado: `src/components/formulario-novo-chamado.js`

```js
/**
 * Formulário de novo chamado.
 * Campos (cada um com <label for>): título (input text), descrição (textarea),
 * categoria e prioridade (select, com opção inicial value="" "Selecione a categoria" /
 * "Selecione a prioridade", seguida das constantes na ordem do domínio).
 * Solicitante: texto somente leitura com o nome do usuário atual (sem campo de nome livre).
 * Botão "Criar chamado" e link "Cancelar" para #/.
 *
 * No envio:
 *  1. preventDefault(); limpa erros anteriores (mensagens, aria-invalid, aria-describedby).
 *  2. Monta { titulo, descricao, categoria, prioridade, solicitante: sessao.obterUsuarioAtual().nome }.
 *  3. Chama criarChamado(dados, obterDataAtual()) uma vez.
 *  4. sucesso:false -> exibe erros (um por campo, primeiro erro do campo), mantém valores,
 *     foca o primeiro campo digitável com erro e NÃO chama aoCriar.
 *  5. sucesso:true -> chama aoCriar(chamado). Se aoCriar lançar, mostra no alerta geral
 *     "Não foi possível salvar o chamado. Tente novamente." e mantém os valores.
 *
 * @param {{
 *   sessao: Sessao,
 *   obterDataAtual: () => Date,
 *   aoCriar: (chamado: Chamado) => void,
 * }} parametros
 * @returns {{ elemento: HTMLFormElement, destruir: () => void }}
 *   destruir cancela a inscrição em aoMudarUsuario, que atualiza o nome do solicitante exibido
 */
export function criarFormularioNovoChamado({ sessao, obterDataAtual, aoCriar }) {}
```

Destino de cada erro devolvido pelo domínio (`erro.campo`):

| `campo` | Onde aparece | Foco |
|---|---|---|
| `titulo`, `descricao`, `categoria`, `prioridade` | `<p id="erro-<campo>" class="erro-campo">` logo depois do campo; o campo recebe `aria-invalid="true"` e `aria-describedby="erro-<campo>"` | primeiro da ordem visual |
| `solicitante` | `<p role="alert">` ao lado do texto do solicitante | não move o foco |
| qualquer outro (ex.: `dataAtual`) | `<p role="alert">` no início do formulário | não move o foco |

A mensagem exibida é a do domínio, caractere por caractere. A ordem visual dos campos está em uma constante local `ORDEM_DOS_CAMPOS = ['titulo', 'descricao', 'categoria', 'prioridade']`.

### Barra de controles: `src/components/barra-controles.js`

```js
/**
 * Barra de filtros, busca e ordenação. Criada uma única vez por página de lista e nunca
 * recriada, por isso o campo de busca mantém foco, cursor e texto enquanto a lista muda.
 * Controles (cada um com <label for>):
 *  - Status: "Todos" + valores de Status; Categoria: "Todas" + CATEGORIAS;
 *    Prioridade: "Todas" + PRIORIDADES (a opção "Todos/Todas" tem value="")
 *  - Busca: <input type="search"> (evento `input`)
 *  - Ordenação: "Mais antigo primeiro" (padrão) e "Mais recente primeiro"
 * Container: <div role="search">, sem <form>, para que Enter no campo de busca não envie nada.
 * A cada mudança chama aoMudar com um objeto novo de EstadoLista.
 *
 * @param {{ estadoInicial: EstadoLista, aoMudar: (estado: EstadoLista) => void }} parametros
 * @returns {{ elemento: HTMLElement }}
 */
export function criarBarraControles({ estadoInicial, aoMudar }) {}
```

### Detalhe e ações: `detalhe-chamado.js` e `acoes-status.js`

```js
/**
 * Bloco de informações do Chamado: título, descrição (elemento com a classe
 * "texto-multilinha", cujo CSS é white-space: pre-wrap), categoria, badges, solicitante,
 * responsável ("Sem responsável"), datas de criação e atualização (formatarDataHora),
 * e "Comentários: N" (N = comentarios.length, 0 quando não for lista).
 * Sem campo nem botão de comentar.
 * @param {Chamado} chamado
 * @returns {HTMLElement}
 */
export function criarDetalheChamado(chamado) {}
```

```js
/**
 * Descritor de uma ação de status. Tabela única que liga botão, permissão, status
 * exigido e função de domínio. Fiel ao código de permissoes.js e regras-status.js.
 *
 * @typedef {Object} DescritorAcao
 * @property {string} id                       identificador (usado em data-acao)
 * @property {string} rotulo                   texto do botão
 * @property {import('../domain/constantes.js').Acao} acaoDePermissao  argumento de sessao.podeExecutar
 * @property {import('../domain/constantes.js').Status} statusExigido  status em que o botão aparece
 * @property {(chamado: Chamado, usuario: Usuario, perfil: Perfil, dataAtual: Date) => ResultadoTransicao} executar
 */

/** @type {ReadonlyArray<DescritorAcao>} */
export const ACOES_DE_STATUS = [
  { id: 'assumir', rotulo: 'Assumir', acaoDePermissao: Acao.ASSUMIR, statusExigido: Status.ABERTO,
    executar: (chamado, usuario, _perfil, dataAtual) => assumirChamado(chamado, usuario, dataAtual) },
  { id: 'avancar', rotulo: 'Avançar status', acaoDePermissao: Acao.MUDAR_STATUS, statusExigido: Status.EM_ANDAMENTO,
    executar: (chamado, _usuario, perfil, dataAtual) => mudarStatus(chamado, Status.RESOLVIDO, perfil, dataAtual) },
  { id: 'reabrir', rotulo: 'Reabrir', acaoDePermissao: Acao.MUDAR_STATUS, statusExigido: Status.RESOLVIDO,
    executar: (chamado, _usuario, perfil, dataAtual) => reabrirChamado(chamado, perfil, dataAtual) },
  { id: 'fechar', rotulo: 'Fechar', acaoDePermissao: Acao.FECHAR, statusExigido: Status.RESOLVIDO,
    executar: (chamado, _usuario, perfil, dataAtual) => mudarStatus(chamado, Status.FECHADO, perfil, dataAtual) },
];

/**
 * Decide quais ações aparecem: status do chamado igual a statusExigido E podeExecutar(acaoDePermissao).
 * Não aplica nenhuma regra de permissão própria. Chamado Fechado ou status desconhecido: lista vazia.
 * @param {Status} status
 * @param {(acao: Acao) => boolean} podeExecutar normalmente sessao.podeExecutar
 * @returns {DescritorAcao[]} na ordem de ACOES_DE_STATUS
 */
export function definirAcoesVisiveis(status, podeExecutar) {}

/**
 * Renderiza os botões das ações visíveis (<button type="button" data-acao="<id>">) e, para
 * Fechado, a mensagem "Um chamado Fechado é definitivo e não pode mais ser alterado.".
 * Ao clicar, chama aoAcionar(descritor). Não chama o domínio: quem decide é a página.
 *
 * @param {{
 *   chamado: Chamado,
 *   podeExecutar: (acao: Acao) => boolean,
 *   aoAcionar: (descritor: DescritorAcao) => void,
 * }} parametros
 * @returns {HTMLElement}
 */
export function criarAcoesStatus({ chamado, podeExecutar, aoAcionar }) {}
```

**Ação, botão e função de domínio (confirmado no código):**

| Botão | Aparece quando | `podeExecutar(...)` | Função de domínio | Permissão checada dentro do domínio |
|---|---|---|---|---|
| Assumir | Aberto | `Acao.ASSUMIR` | `assumirChamado(chamado, usuario, dataAtual)` | `permiteAcao(usuario.perfil, Acao.ASSUMIR)` |
| Avançar status | Em andamento | `Acao.MUDAR_STATUS` | `mudarStatus(chamado, Status.RESOLVIDO, perfil, dataAtual)` | `Acao.MUDAR_STATUS` (destino diferente de Fechado) |
| Reabrir | Resolvido | `Acao.MUDAR_STATUS` | `reabrirChamado(chamado, perfil, dataAtual)` | `Acao.MUDAR_STATUS` |
| Fechar | Resolvido | `Acao.FECHAR` | `mudarStatus(chamado, Status.FECHADO, perfil, dataAtual)` | `Acao.FECHAR` (destino Fechado) |

Hoje `permiteAcao` devolve o mesmo resultado para as três ações, mas a interface usa a ação certa de cada botão. Assim, se a regra de permissão mudar no domínio, a interface acompanha sem alteração.

### Rotas: `src/components/rotas.js`

```js
/**
 * @typedef {{ tipo: 'lista' } | { tipo: 'novo' } | { tipo: 'detalhe', id: string } | { tipo: 'naoEncontrada' }} Rota
 */

/**
 * Interpreta o hash da URL. Função pura e total: nunca lança erro, para qualquer entrada.
 *  - '', '#', '#/'                 -> lista
 *  - '#/novo'                      -> novo
 *  - '#/chamado/<segmento>'        -> detalhe, quando o segmento (sem '/') decodificado com
 *                                     decodeURIComponent tem de 1 a 128 caracteres e não contém '/'
 *  - qualquer outro valor (inclui '#/chamado/', '#/chamado/a/b', '#/novo/x', '%' malformado,
 *    valores que não são texto) -> naoEncontrada
 * @param {unknown} hash
 * @returns {Rota}
 */
export function interpretarHash(hash) {}

/**
 * Monta o hash do detalhe com o id codificado por encodeURIComponent.
 * @param {string} id
 * @returns {string} ex.: "#/chamado/a%3Fb"
 */
export function montarHashDetalhe(id) {}

export const HASH_LISTA = '#/';
export const HASH_NOVO = '#/novo';
```

`interpretarHash` não consulta o repositório. Um id `%` malformado vira `naoEncontrada` antes de qualquer leitura de dados.

### Páginas: contratos comuns

```js
/**
 * Dependências injetadas em todas as páginas. Em produção vêm de main.js;
 * nos testes vêm de um armazenamento em memória, uma data fixa e um `navegar` espião.
 *
 * @typedef {Object} DependenciasPagina
 * @property {RepositorioChamados} repositorio
 * @property {Sessao} sessao
 * @property {() => Date} obterDataAtual   padrão em produção: () => new Date()
 * @property {(hash: string) => void} navegar   padrão em produção: (hash) => { window.location.hash = hash }
 */

/**
 * Toda página devolve o elemento e uma função de limpeza.
 * `destruir` cancela inscrições em sessao.aoMudarUsuario e é chamada pelo roteador
 * antes de montar a página seguinte.
 * @typedef {Object} Pagina
 * @property {HTMLElement} elemento   uma <section>, nunca um <main>
 * @property {() => void} destruir
 */
```

```js
/** @param {DependenciasPagina} dependencias @returns {Pagina} */
export function criarPaginaLista(dependencias) {}

/** @param {DependenciasPagina} dependencias @returns {Pagina} */
export function criarPaginaNovo(dependencias) {}

/** @param {DependenciasPagina} dependencias @param {string} id @returns {Pagina} */
export function criarPaginaDetalhe(dependencias, id) {}

/** Mensagem "Página não encontrada." e link para #/. @returns {Pagina} */
export function criarPaginaNaoEncontrada() {}
```

### Roteador e aplicação

```js
/**
 * Liga o hash da URL às páginas. Em cada renderização:
 *  1. lê janela.location.hash e chama interpretarHash;
 *  2. chama destruir() da página anterior;
 *  3. cria a página da rota (criarPaginaLista, criarPaginaNovo, criarPaginaDetalhe ou criarPaginaNaoEncontrada);
 *  4. areaPrincipal.replaceChildren(pagina.elemento), de modo que a área tenha exatamente uma página.
 * Renderiza uma vez ao iniciar (hash já presente na URL) e a cada evento `hashchange`.
 * Se criar a página lançar um erro inesperado, exibe a página "não encontrada" em vez de deixar a tela vazia.
 *
 * @param {{ areaPrincipal: HTMLElement, dependencias: DependenciasPagina, janela?: Window }} parametros
 * @returns {{ renderizar: () => void, parar: () => void }}
 *   renderizar: usado pelos testes (jsdom dispara hashchange de forma assíncrona);
 *   parar: remove o ouvinte de hashchange e chama destruir() da página atual
 */
export function iniciarRoteador({ areaPrincipal, dependencias, janela = window }) {}
```

```js
/**
 * Monta a aplicação dentro de `raiz` (#app): casca + roteador. Existe como função própria
 * para que a ligação seja testável; main.js apenas a chama com as instâncias reais.
 * @param {{ raiz: HTMLElement, repositorio: RepositorioChamados, sessao: Sessao,
 *           obterDataAtual?: () => Date, janela?: Window }} parametros
 * @returns {{ parar: () => void }}
 */
export function montarAplicacao({ raiz, repositorio, sessao, obterDataAtual = () => new Date(), janela = window }) {}
```

```js
// src/main.js (resumo)
import './styles/tokens.css';
import './styles/base.css';
import './styles/componentes.css';
import './styles/paginas.css';
import { criarRepositorioChamadosLocalStorage } from './services/repositorio-chamados-local-storage.js';
import { criarSessao } from './session/sessao.js';
import { montarAplicacao } from './pages/aplicacao.js';

montarAplicacao({
  raiz: document.querySelector('#app'),
  repositorio: criarRepositorioChamadosLocalStorage(),
  sessao: criarSessao(),
});
```

`navegar` padrão fica em `aplicacao.js`: `(hash) => { janela.location.hash = hash; }`. A navegação após criar um chamado é só `dependencias.navegar(montarHashDetalhe(salvo.id))`. Nos testes, `navegar` é um espião (`vi.fn()`), e o teste confere o hash recebido sem depender de `hashchange`. Um teste de integração em `aplicacao.test.js` usa a `janela` real do jsdom, troca `location.hash` e chama `renderizar()`.

### Páginas: comportamento

**`criarPaginaLista`.**

- Lê `repositorio.listarTodos()` exatamente 1 vez, dentro de `try/catch`. Em erro: `<p role="alert">Não foi possível carregar os chamados. Tente novamente.</p>`, sem cards, sem mensagens de vazio.
- Mantém `estado` (um `EstadoLista`) e a lista lida (`chamadosLidos`) em variáveis locais da função. Cada mudança na barra de controles chama `aoMudar(novoEstado)`, que roda `filtrarChamados` e depois `ordenarChamados` sobre `chamadosLidos` e substitui **somente** o conteúdo da região de resultados (`regiaoResultados.replaceChildren(...)`). A barra não é recriada e o repositório não é lido de novo.
- A região de resultados contém: contador ("N chamados", `aria-live="polite"`), e então a lista de cards, ou a mensagem "Nenhum chamado cadastrado." com link para `#/novo`, ou a mensagem "Nenhum chamado corresponde aos filtros.".
- No PR 8 a página mostra os chamados na ordem do repositório, sem barra. No PR 10 passa a usar a barra, o filtro e a ordenação.
- Não depende do perfil, então não se inscreve em `aoMudarUsuario`. Trocar de usuário não perde os filtros.

**`criarPaginaNovo`.** Compõe `criarFormularioNovoChamado`. O `aoCriar` recebido pelo formulário faz `const salvo = repositorio.salvar(chamado); navegar(montarHashDetalhe(salvo.id));`. Se `salvar` lançar, o formulário captura e exibe a mensagem de falha. `destruir` chama o `destruir` do formulário.

**`criarPaginaDetalhe`.**

- Lê `repositorio.buscarPorId(id)` uma vez em `try/catch`. `null`: "Chamado não encontrado." e link para `#/`. Erro: `<p role="alert">Não foi possível carregar o chamado. Tente novamente.</p>` e link para `#/`. Nos dois casos sem dados e sem ações. Em qualquer resultado há o link para a lista.
- Guarda `chamadoAtual`. Tem duas regiões: `regiaoDetalhe` (`criarDetalheChamado(chamadoAtual)`) e `regiaoAcoes` (`criarAcoesStatus(...)`), mais `regiaoAvisos`, que contém no máximo um `<p role="alert">`.
- `aoAcionar(descritor)`:
  1. `regiaoAvisos.replaceChildren()`.
  2. `const dataAtual = obterDataAtual();` (lida só aqui, uma vez por clique).
  3. `const resultado = descritor.executar(chamadoAtual, sessao.obterUsuarioAtual(), sessao.obterPerfilAtual(), dataAtual);` (uma chamada ao domínio por clique).
  4. `resultado.sucesso === false`: mostra `resultado.motivo` em um `<p role="alert">` e termina, sem `atualizar`.
  5. Senão: `try { chamadoAtual = repositorio.atualizar(resultado.chamado); } catch { mostra "Não foi possível gravar a alteração do chamado. Tente novamente." em role="alert"; return; }`.
  6. Em sucesso, redesenha `regiaoDetalhe` e `regiaoAcoes` com o chamado gravado. Os avisos já foram limpos no passo 1.
- Assina `sessao.aoMudarUsuario` e, ao trocar de usuário, redesenha só `regiaoAcoes` (e limpa avisos). `destruir` cancela a assinatura.
- Um `Error` lançado pelo domínio (data inválida) é erro de uso e não é capturado: a data vem de `obterDataAtual`, que devolve sempre uma `Date` válida em produção.

### Funções novas do domínio

#### `src/domain/normalizar-texto.js`

```js
/**
 * Prepara um texto para comparação: decompõe em NFD, remove as marcas diacríticas
 * (\p{M}) e converte para minúsculas. Não altera o texto original exibido na tela.
 * Valor que não é texto (undefined, null, número) vira ''.
 * Pura e idempotente: normalizarTexto(normalizarTexto(x)) === normalizarTexto(x).
 *
 * @param {unknown} texto
 * @returns {string}
 */
export function normalizarTexto(texto) {}
```

#### `src/domain/filtragem-chamados.js`

```js
import { CATEGORIAS, PRIORIDADES, Status } from './constantes.js';
import { normalizarTexto } from './normalizar-texto.js';

/**
 * @typedef {Object} Filtros
 * @property {string} status       um valor de Status, ou '' para "Todos"
 * @property {string} categoria    um valor de CATEGORIAS, ou '' para "Todas"
 * @property {string} prioridade   um valor de PRIORIDADES, ou '' para "Todas"
 */

/** Filtros sem seleção. Congelado. @type {Readonly<Filtros>} */
export const FILTROS_VAZIOS = Object.freeze({ status: '', categoria: '', prioridade: '' });

/**
 * Filtra Chamados por status, categoria, prioridade e texto. Função pura.
 *  - Sempre devolve uma lista nova (inclusive sem filtros), mantendo a ordem recebida.
 *  - Um filtro com valor fora do conjunto válido (inclusive '' e undefined) é ignorado.
 *  - Todos os critérios ativos valem ao mesmo tempo (interseção; a ordem de aplicação não importa).
 *  - Busca: termo sem espaços nas pontas, normalizado com normalizarTexto, procurado com
 *    String.prototype.includes no título e na descrição também normalizados. Não usa RegExp,
 *    então ".", "*", "(", "[" e "\" são texto literal. Termo vazio ou só espaços não filtra.
 *  - `chamados` que não seja lista devolve [].
 *
 * @param {Chamado[]} chamados
 * @param {Partial<Filtros>} [filtros]
 * @param {string} [termoBusca]
 * @returns {Chamado[]}
 */
export function filtrarChamados(chamados, filtros = FILTROS_VAZIOS, termoBusca = '') {}
```

A validade de cada filtro é conferida com `Object.values(Status).includes(...)`, `CATEGORIAS.includes(...)` e `PRIORIDADES.includes(...)`, sem repetir textos.

#### `src/domain/ordenacao-chamados.js`

```js
import { PRIORIDADES } from './constantes.js';

/** @typedef {'maisAntigoPrimeiro' | 'maisRecentePrimeiro'} OrdenacaoPorData */

/** Opções de ordenação por data. @type {{ MAIS_ANTIGO_PRIMEIRO: OrdenacaoPorData, MAIS_RECENTE_PRIMEIRO: OrdenacaoPorData }} */
export const Ordenacao = {
  MAIS_ANTIGO_PRIMEIRO: 'maisAntigoPrimeiro',
  MAIS_RECENTE_PRIMEIRO: 'maisRecentePrimeiro',
};

/**
 * Ordena Chamados. Função pura: devolve uma lista nova e não altera a recebida.
 *  1. Prioridade primeiro: Crítica, Alta, Média, Baixa. O ranking é derivado da posição
 *     em PRIORIDADES (maior índice vem antes), então "Crítica" fica sempre no topo,
 *     em qualquer Ordenacao. Prioridade fora de PRIORIDADES fica depois de todas as válidas.
 *  2. Dentro da mesma prioridade, por dataCriacao (não por dataAtualizacao): mais antiga
 *     primeiro (padrão) ou mais recente primeiro. Data inválida fica depois das válidas.
 *  3. Empates mantêm a ordem recebida (Array.prototype.sort é estável desde o ES2019).
 *  Ordenacao ausente ou desconhecida usa MAIS_ANTIGO_PRIMEIRO, sem lançar erro.
 *
 * @param {Chamado[]} chamados
 * @param {OrdenacaoPorData} [ordenacao]
 * @returns {Chamado[]}
 */
export function ordenarChamados(chamados, ordenacao = Ordenacao.MAIS_ANTIGO_PRIMEIRO) {}
```

Comparador (descrição, para a autora explicar): `comparar(a, b)` calcula `rankA = PRIORIDADES.indexOf(a.prioridade)` e `rankB`, tratando `-1` como "pior que todos"; se os ranks diferem, o de maior rank vem antes. Se são iguais, compara `a.dataCriacao.getTime()` e `b.dataCriacao.getTime()` (invertido para "mais recente primeiro"); data inválida (`NaN`) vai para depois das válidas sem entrar na subtração, para o comparador continuar consistente. Se tudo empata, devolve `0`.

## Data Models

Os tipos `Chamado`, `Comentario`, `Erro`, `ResultadoCriacao`, `ResultadoTransicao` e `Usuario` são os da spec `dominio-e-dados` e são reaproveitados por `import('...')` em JSDoc. Tipos novos desta spec:

```js
/**
 * Estado da página de lista. Vive só em memória, dentro de criarPaginaLista.
 * Volta ao valor inicial sempre que a página é aberta de novo.
 * @typedef {Object} EstadoLista
 * @property {Filtros} filtros          inicia como FILTROS_VAZIOS
 * @property {string} termoBusca        inicia como ''
 * @property {OrdenacaoPorData} ordenacao  inicia como Ordenacao.MAIS_ANTIGO_PRIMEIRO
 */

/** Resultado de interpretarHash. Ver "Rotas". @typedef {Object} Rota */

/** Contrato das páginas. Ver "Páginas: contratos comuns". @typedef {Object} Pagina */
/** Dependências injetadas. @typedef {Object} DependenciasPagina */
/** Ação de status. @typedef {Object} DescritorAcao */
```

Sem persistência nova: filtros, busca e ordenação não vão para `localStorage` nem para a sessão. O repositório continua sendo o único dono dos Chamados, e a sessão continua guardando só o usuário atual.

### Atualização reativa: resumo

| Situação | O que é redesenhado | O que é preservado |
|---|---|---|
| Mudança de filtro, busca ou ordenação | Só `regiaoResultados` (contador e lista) | Barra de controles inteira (foco, cursor, texto do campo de busca); nenhuma nova leitura do repositório |
| Troca de usuário na página de lista | Seletor e mensagem de perfil (na casca) | Filtros, busca e ordenação |
| Troca de usuário na página de detalhe | Só `regiaoAcoes` e avisos | Dados do chamado exibidos |
| Troca de usuário na página de novo chamado | Só o texto do solicitante | Valores digitados e erros exibidos |
| Mudança de rota | Página inteira (`replaceChildren`) | Casca |
| Ação de status com sucesso | `regiaoDetalhe` e `regiaoAcoes` | Barra de navegação e casca |

Quando o roteador troca de página, ele chama `destruir()` da anterior, o que cancela a inscrição em `aoMudarUsuario`. Sem isso, ouvintes de páginas antigas continuariam registrados na sessão e tentariam atualizar elementos que saíram da tela.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

**Nota sobre a ferramenta de teste.** Como na spec `dominio-e-dados`, nenhuma biblioteca de testes baseados em propriedade (como `fast-check`) é adicionada: `tech.md` pede não adicionar dependências sem justificar e confirmar, e `jsdom` é a única nova. Além disso, `structure.md` exige listas fixas de casos, sem `Math.random`, e `it.each` em vez de laço dentro de um único `it`. Por isso **cada propriedade abaixo é um teste parametrizado do Vitest com `it.each` sobre uma lista fixa e curada de casos**, escolhida à mão para incluir os valores típicos e as bordas (vazio, `undefined`, acentos, caracteres especiais, empates, valores inválidos). Quando o espaço é pequeno e finito (status, perfis, usuários, as 4 ações), a lista cobre todas as combinações. Cada teste fica logo abaixo de um comentário `// Feature: interface, Property N: <enunciado resumido>`.

Propriedades que dizem "para toda combinação" são verificadas com uma lista fixa de combinações, e cada linha de `it.each` é um teste independente (um caso que falha aparece com o nome do caso).

Reflexão sobre redundância: as propriedades de filtragem foram unidas em duas (interseção/comutatividade e busca), as de ordenação em uma, as de pureza das duas funções em uma, e a "texto literal" cobre card, detalhe, mensagens de erro e o helper `criarElemento` com a mesma lista de cargas.

### Property 1: Interpretação do hash é total e correta

Para todo valor de uma lista fixa de entradas (`''`, `'#'`, `'#/'`, `'#/novo'`, `'#/chamado/abc'`, `'#/chamado/'`, `'#/chamado/a/b'`, `'#/novo/x'`, `'#/outra'`, `'#/chamado/%E0%A4%A'`, um id de 128 e outro de 129 caracteres, `undefined`, `null`, `42`), `interpretarHash` não lança erro e devolve exatamente a rota esperada: `lista` para `''`, `'#'` e `'#/'`; `novo` para `'#/novo'`; `detalhe` com o id decodificado para `'#/chamado/<id>'` válido; e `naoEncontrada` para todo o resto, inclusive sequência de escape malformada.

**Validates: Requirements 1.1, 1.2, 1.3, 1.5, 15.6**

### Property 2: Ida e volta do id no hash

Para todo id de uma lista fixa (UUID, `'a b'`, `'a?b'`, `'a#b'`, `'100%'`, `'ação'`, `'x&y=z'`), `interpretarHash(montarHashDetalhe(id))` devolve `{ tipo: 'detalhe', id }` com o id idêntico ao original, e o `href` do card de um Chamado com esse id é `montarHashDetalhe(id)`.

**Validates: Requirements 1.3, 4.6, 15.4, 15.5**

### Property 3: Formatação de data pt-BR

Para toda `Date` válida de uma lista fixa (meia-noite, 23:59, 31/12, 29/02 de ano bissexto, hora 00:05), `formatarDataHora(data, 'UTC')` devolve exatamente `dd/mm/aaaa hh:mm` com 24 horas (por exemplo `31/12/2024 14:05`). Para todo valor de uma lista fixa de entradas inválidas (`new Date('x')`, `undefined`, `null`, `'2024-01-01'`, `42`), devolve `'Data indisponível'` sem lançar erro, e card e detalhe continuam exibindo os demais campos.

**Validates: Requirements 4.4, 4.5, 12.8, 12.9**

### Property 4: Badges exibem o valor exato e têm classe distinta

Para todo valor de `Object.values(Status)`, `criarBadgeStatus` exibe exatamente esse texto e aplica uma classe de cor que nenhum outro valor de Status recebe. Para todo valor de `PRIORIDADES`, o mesmo vale para `criarBadgePrioridade`. Para todo valor de uma lista fixa de inválidos (`undefined`, `null`, `''`, `'xyz'`, `5`), o badge é criado sem lançar erro, sem nenhuma das 4 classes de cor e com o texto recebido (vazio para `undefined`, `null` e `''`).

**Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6**

### Property 5: Texto de usuário é sempre literal

Para toda carga de uma lista fixa (`'<b>x</b>'`, `'<script>alert(1)</script>'`, `'<img src=x onerror=alert(1)>'`, `'&lt;i&gt;'`, texto com quebras de linha), quando usada como título, descrição, solicitante ou responsável de um Chamado exibido no card e no detalhe, como mensagem de erro de validação e como argumento de `criarElemento`: o `textContent` do elemento contém a carga caractere por caractere, nenhum elemento `b`, `script`, `img` ou `i` aparece no DOM, e o elemento da descrição tem a classe `texto-multilinha`. `criarElemento` lança `Error` para atributos cujo nome começa com `on`.

**Validates: Requirements 4.7, 7.7, 12.3, 15.1, 15.3**

### Property 6: Normalização de texto ignora caixa e acento e é idempotente

Para todo texto de uma lista fixa (`'Conexão'`, `'ÚLTIMO'`, `'réde'`, `'ação'`, `'Ça va'`, `''`, `'abc'`), `normalizarTexto(x)` não tem caracteres de marca (`\p{M}`), não tem letras maiúsculas, e `normalizarTexto(normalizarTexto(x)) === normalizarTexto(x)`. Para entradas que não são texto (`undefined`, `null`, `5`), devolve `''`. O texto original do Chamado não é alterado.

**Validates: Requirements 10.3, 10.4**

### Property 7: Filtros combinados equivalem à interseção e não dependem da ordem

Para toda combinação de uma lista fixa de filtros (apenas status, apenas categoria, apenas prioridade, cada par, os três juntos) e para uma lista fixa de Chamados que cobre todos os valores: `filtrarChamados(chamados, filtros)` devolve exatamente os Chamados presentes nos resultados de cada filtro aplicado sozinho (interseção), na ordem recebida, e aplicar os filtros em sequência em qualquer ordem (status e depois categoria, ou o contrário) devolve o mesmo resultado. Combinar filtros com um termo de busca devolve a interseção do resultado dos filtros com o resultado da busca, independentemente de qual critério é aplicado primeiro.

**Validates: Requirements 9.2, 9.3, 9.4, 9.6, 10.6**

### Property 8: Filtro ou busca inativos não excluem ninguém

Para todo valor de uma lista fixa de filtros inativos (`FILTROS_VAZIOS`, `undefined`, `{}`, `{ status: 'Inexistente' }`, `{ categoria: '' }`, `{ prioridade: null }`) e de termos inativos (`''`, `'   '`, `'\t'`, `undefined`), `filtrarChamados` devolve todos os Chamados na mesma ordem, em uma lista nova (diferente por identidade). Uma lista de entrada vazia devolve lista vazia.

**Validates: Requirements 8.4, 9.5, 9.9, 10.5**

### Property 9: Busca ignora caixa e acento nos dois sentidos, procura só em título e descrição e trata especiais como literal

Para todo par (termo, texto) de uma lista fixa que inclui `('conexao', 'Conexão')`, `('ÚLTIMO', 'ultimo')`, `('rede', 'Réde')`, `('REDE', 'rede')`, `('rede', 'REDE')`: o Chamado é encontrado quando o texto está no título e quando está na descrição. Para todo termo de uma lista fixa de caracteres especiais (`'.'`, `'*'`, `'('`, `'['`, `'\\'`, `'a.c'`, `'+'`): a busca não lança erro, encontra somente Chamados cujo título ou descrição contém o termo literal (por exemplo, `'.'` não encontra `'abc'`), e um termo presente apenas em solicitante, responsável ou categoria não encontra o Chamado. Espaços nas pontas do termo são ignorados.

**Validates: Requirements 10.2, 10.3, 10.4, 10.7**

### Property 10: Ordenação por prioridade, data e estabilidade

Para toda `Ordenacao` de `[MAIS_ANTIGO_PRIMEIRO, MAIS_RECENTE_PRIMEIRO, 'invalida', undefined]` aplicada a cada lista fixa de Chamados (lista de todas as prioridades misturadas, vários chamados Críticos, empates de prioridade e data, prioridades inválidas, datas inválidas, lista vazia, um elemento): (a) todo Crítico aparece antes de todo não Crítico; (b) a prioridade nunca piora ao longo da lista, na ordem Crítica, Alta, Média, Baixa; (c) dentro da mesma prioridade, as datas de criação crescem em `MAIS_ANTIGO_PRIMEIRO` (e em `'invalida'` e `undefined`) e decrescem em `MAIS_RECENTE_PRIMEIRO`; (d) Chamados com prioridade e data iguais mantêm a ordem relativa recebida; (e) prioridade fora de `PRIORIDADES` fica depois de todas as válidas, com a ordem de data da ordenação escolhida; (f) a ordenação usa `dataCriacao`, mesmo quando `dataAtualizacao` sugere outra ordem; (g) os ids do resultado, ordenados, são iguais aos ids da entrada (mesmo multiconjunto, sem omitir nem duplicar); (h) ordenar o resultado de novo não muda nada.

**Validates: Requirements 8.5, 8.8, 11.2, 11.3, 11.4, 11.5, 11.7, 11.8**

### Property 11: Filtrar e ordenar são puras

Para toda entrada de uma lista fixa de casos (lista com filtros e busca ativos, lista sem filtros, lista vazia), uma cópia profunda feita antes de `filtrarChamados` e de `ordenarChamados` é igual à lista, aos Chamados e aos filtros depois da chamada; o resultado é uma lista diferente por identidade da recebida; e chamar duas vezes com as mesmas entradas devolve resultados iguais.

**Validates: Requirements 8.2, 8.3, 8.4, 8.6**

### Property 12: A lista exibida corresponde ao estado e é lida uma vez

Para toda sequência de interações de uma lista fixa de roteiros (mudar status; mudar categoria; digitar um termo; mudar a ordenação; voltar tudo para "Todos"; combinar filtros que não encontram nada), a página de lista exibe um card por Chamado do resultado de `ordenarChamados(filtrarChamados(lidos, filtros, termo), ordenacao)`, na mesma ordem; o contador é igual ao número de cards (0 quando nenhum); `listarTodos` foi chamado exatamente 1 vez no total; o campo de busca mantém o mesmo elemento e o texto digitado; e as mensagens de "sem chamados" e "nenhum corresponde aos filtros" aparecem só nos casos corretos.

**Validates: Requirements 5.1, 5.2, 5.3, 5.5, 9.7, 10.8, 11.6**

### Property 13: Erros de validação aparecem um por campo, com acessibilidade e sem perda de dados

Para toda combinação de uma lista fixa de formulários inválidos (cada campo vazio isolado, título com 4 caracteres, todos os campos vazios, categoria vazia e prioridade vazia, descrição só com espaços): depois do envio, cada campo inválido tem exatamente uma mensagem, idêntica à primeira mensagem do domínio para esse campo; o campo tem `aria-invalid="true"` e `aria-describedby` apontando para o `id` da mensagem; os campos válidos não têm nenhum dos dois; o foco está no primeiro campo inválido na ordem título, descrição, categoria, prioridade; os valores digitados permanecem; e `salvar` não foi chamado. Ao corrigir os campos e enviar de novo, nenhuma mensagem nem atributo de erro permanece.

**Validates: Requirements 6.7, 7.1, 7.2, 7.3, 7.4, 7.5**

### Property 14: Ações visíveis dependem só do status e de `podeExecutar`

Para toda combinação de `Object.values(Status)` e dos 4 usuários de `LISTA_DE_USUARIOS`, mais um status desconhecido: `definirAcoesVisiveis(status, sessao.podeExecutar)` devolve exatamente `Assumir` para Aberto, `Avançar status` para Em andamento, `Reabrir` e `Fechar` para Resolvido, e nenhuma para Fechado (a página exibe a mensagem de chamado definitivo), quando `podeExecutar` é verdadeiro. Quando `podeExecutar` devolve falso para uma ação (Solicitante), o botão dessa ação não existe no DOM. Com uma função `podeExecutar` falsa que só libera `Acao.FECHAR`, só o botão Fechar aparece em Resolvido, o que prova que cada botão consulta a sua própria ação.

**Validates: Requirements 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 13.12**

### Property 15: Cada botão chama a função de domínio certa uma vez e grava o resultado

Para cada ação de `[Assumir, Avançar status, Reabrir, Fechar]` (status de partida correspondente, Atendente, data fixa): um clique chama `obterDataAtual` 1 vez e a função de domínio da tabela (`assumirChamado`; `mudarStatus` com `Status.RESOLVIDO`; `reabrirChamado`; `mudarStatus` com `Status.FECHADO`) 1 vez, com o Chamado, o usuário ou perfil da sessão e a data lida; `atualizar` do repositório é chamado 1 vez com o Chamado devolvido pelo domínio; a tela passa a mostrar o novo status, o responsável e a data de atualização; nenhum `role="alert"` permanece; e o repositório contém o Chamado gravado. A lista aberta depois mostra o mesmo status e responsável.

**Validates: Requirements 13.7, 13.8, 13.9, 13.10, 13.13, 14.1, 14.2, 14.7, 14.8**

### Property 16: Recusa do domínio ou falha de gravação não altera nada e mantém os botões

Para todo cenário de uma lista fixa (Avançar status em Em andamento sem comentários; ação recusada por um domínio simulado com motivo conhecido; `atualizar` que lança erro): a tela mostra exatamente um elemento `role="alert"`, com o motivo do domínio caractere por caractere nos dois primeiros cenários e com a mensagem de falha de gravação no terceiro; `atualizar` não é chamado quando o domínio recusa; o status, o responsável e a data de atualização exibidos são os de antes; o Chamado no repositório tem os mesmos valores de antes; e os botões continuam disponíveis para novo clique.

**Validates: Requirements 14.3, 14.4, 14.5, 14.6, 14.9**

### Property 17: Mensagem de perfil acompanha o usuário atual

Para todo usuário de `LISTA_DE_USUARIOS` e toda troca entre dois usuários de uma lista fixa de pares (Solicitante para Atendente, Atendente para Solicitante, Solicitante para Solicitante): a mensagem de indisponibilidade das ações existe exatamente quando o perfil atual é Solicitante, em cada rota da lista fixa (`#/`, `#/novo`, detalhe, rota inválida), e o seletor mostra o novo usuário como única opção selecionada.

**Validates: Requirements 2.2, 2.3, 2.4, 2.6, 2.7**

### Property 18: Trocar de página cancela as inscrições da página anterior

Para toda sequência de navegações de uma lista fixa (lista para detalhe, detalhe para lista, detalhe para novo, novo para rota inválida), depois de cada troca de rota o número de ouvintes registrados em `sessao.aoMudarUsuario` é igual ao da casca mais o da página atual (medido com uma sessão que conta registros e cancelamentos), e uma troca de usuário não atualiza elementos de páginas já removidas. Em cada rota, `#app` contém uma casca com um `<main>` que tem exatamente um filho de página.

**Validates: Requirements 1.4, 2.4, 13.11**

## Error Handling

| Situação | Quem detecta | O que o usuário vê | O que não acontece |
|---|---|---|---|
| Campo inválido no formulário | `criarChamado` devolve `erros` | Mensagem do domínio ao lado do campo, `aria-invalid`, foco no primeiro campo inválido | `salvar` não é chamado; valores digitados são mantidos |
| Erro com `campo: 'solicitante'` | `criarChamado` | `role="alert"` ao lado do nome do solicitante | O foco não se move |
| Erro com outro `campo` (ex.: `dataAtual`) | `criarChamado` | `role="alert"` no início do formulário | Demais erros e valores não são descartados |
| `salvar` lança | formulário, ao chamar `aoCriar` | "Não foi possível salvar o chamado. Tente novamente." em `role="alert"` | Nenhuma navegação; valores mantidos |
| `listarTodos` lança | página de lista | "Não foi possível carregar os chamados. Tente novamente." em `role="alert"` | Sem cards e sem mensagens de vazio |
| Nenhum chamado cadastrado | página de lista | "Nenhum chamado cadastrado." e link para `#/novo` | Sem cards |
| Filtros sem resultado | página de lista | "Nenhum chamado corresponde aos filtros." | Filtros e busca permanecem |
| `buscarPorId` devolve `null` | página de detalhe | "Chamado não encontrado." e link para a lista | Sem dados e sem ações |
| `buscarPorId` lança | página de detalhe | "Não foi possível carregar o chamado. Tente novamente." em `role="alert"` e link para a lista | Sem dados e sem ações |
| Domínio recusa a ação de status | página de detalhe | `motivo` do domínio em um único `role="alert"` | `atualizar` não é chamado; botões continuam |
| `atualizar` lança | página de detalhe | "Não foi possível gravar a alteração do chamado. Tente novamente." em `role="alert"` | Valores na tela e no repositório não mudam |
| Hash inválido ou `%` malformado | `interpretarHash` | "Página não encontrada." e link para a lista | Repositório não é consultado |
| Data inválida no Chamado | `formatarDataHora` | "Data indisponível" | Demais campos continuam |

Princípios:

- As mensagens de falha de armazenamento são fixas e em português. O texto do `Error` do repositório (por exemplo, "dados corrompidos") não é exibido: a interface não depende do texto interno nem expõe detalhes técnicos.
- A mensagem de recusa do domínio (`motivo`) é exibida como veio, sem reescrever regras.
- Há no máximo um elemento `role="alert"` de ação por vez na página de detalhe. O elemento é criado quando necessário e removido a cada nova ação, em vez de manter um alerta vazio sempre presente.
- Erros de uso da API (data inválida, `dataAtual`) não são capturados na interface. `obterDataAtual` devolve sempre uma `Date` válida em produção, e nos testes é sempre uma data fixa.
- Comportamento esperado até a Spec C: tentar resolver um Chamado Em andamento sem comentários é recusado pelo domínio ("Para resolver o chamado, é necessário ao menos um comentário.") e a mensagem aparece na tela.

## Segurança contra XSS

- **Helper único.** `criarElemento` (em `src/components/elemento.js`) usa só `createElement`, `textContent`, `createTextNode` e `setAttribute`. Nomes de atributo começando com `on` lançam erro. Nenhum texto do usuário é usado como valor de `href`; os `href` de chamado vêm de `montarHashDetalhe`, que aplica `encodeURIComponent`.
- **Quebras de linha na descrição.** O texto vai em `textContent` e a classe CSS `.texto-multilinha { white-space: pre-wrap; overflow-wrap: anywhere; }` preserva as quebras. Não há conversão de `\n` em `<br>`.
- **Regra de lint.** Decisão: usar `no-restricted-properties` do ESLint, em um bloco de `eslint.config.js` para `src/components/**/*.js`, `src/pages/**/*.js` e `src/main.js`, com `ignores` para `**/*.test.js`:

  ```js
  {
    files: ['src/components/**/*.js', 'src/pages/**/*.js', 'src/main.js'],
    ignores: ['**/*.test.js'],
    rules: {
      'no-restricted-properties': ['error',
        { property: 'innerHTML', message: 'Use textContent ou criarElemento.' },
        { property: 'outerHTML', message: 'Use textContent ou criarElemento.' },
        { property: 'insertAdjacentHTML', message: 'Use textContent ou criarElemento.' },
      ],
    },
  }
  ```

  Motivos: roda em `npm run lint` e no CI, que já existem; aponta a linha exata; funciona também para `el['innerHTML']`; não precisa de dependência nova. Um teste que lê os arquivos como texto seria mais frágil (acha a palavra em comentários) e duplicaria o trabalho do lint. A verificação inicial é manual: escrever `x.innerHTML = ''` em um componente, confirmar que `npm run lint` falha e desfazer.

## Acessibilidade e CSS

Todos os valores abaixo ficam em `src/styles/tokens.css` como variáveis CSS. As razões de contraste são cálculos aproximados pela fórmula de luminância relativa da WCAG; a implementação deve conferi-las com uma ferramenta (por exemplo, o inspetor do navegador) e ajustar o valor se algum par ficar abaixo do mínimo.

| Uso | Texto | Fundo | Razão aproximada | Mínimo |
|---|---|---|---|---|
| Texto principal | `#1f2933` | `#ffffff` | 14:1 | 4,5:1 |
| Texto secundário | `#52606d` | `#ffffff` | 6,4:1 | 4,5:1 |
| Link e botão primário (texto branco) | `#ffffff` | `#1d4ed8` | 6,7:1 | 4,5:1 |
| Cabeçalho | `#ffffff` | `#102a43` | 14,6:1 | 4,5:1 |
| Mensagem de erro | `#b42318` | `#ffffff` | 6,6:1 | 4,5:1 |
| Borda de campo | `#7b8794` | `#ffffff` | 3,7:1 | 3:1 |
| Foco no conteúdo | contorno `#1d4ed8` | `#ffffff` | 6,7:1 | 3:1 |
| Foco no cabeçalho | contorno `#ffd166` | `#102a43` | cerca de 10:1 | 3:1 |
| Badge Aberto | `#1e3a8a` | `#dbeafe` | 8,5:1 | 4,5:1 |
| Badge Em andamento | `#78350f` | `#fef3c7` | 8,1:1 | 4,5:1 |
| Badge Resolvido | `#14532d` | `#dcfce7` | 8,3:1 | 4,5:1 |
| Badge Fechado | `#323f4b` | `#e4e7eb` | 8,7:1 | 4,5:1 |
| Badge Baixa | `#0c4a6e` | `#e0f2fe` | cerca de 8:1 | 4,5:1 |
| Badge Média | `#4c1d95` | `#ede9fe` | cerca de 10:1 | 4,5:1 |
| Badge Alta | `#7c2d12` | `#ffedd5` | cerca de 8:1 | 4,5:1 |
| Badge Crítica | `#ffffff` | `#b42318` | 6,6:1 | 4,5:1 |

Práticas:

- **Foco visível.** `:focus-visible { outline: 3px solid var(--cor-foco); outline-offset: 2px; }` para `a`, `button`, `input`, `select` e `textarea`. O contorno nunca é removido sem substituto. No cabeçalho, a variável `--cor-foco` usa o tom claro.
- **Cor nunca é o único sinal.** Status e prioridade têm o texto dentro do badge. Campo com erro tem a mensagem em texto, além da borda vermelha. Nenhum controle é desabilitado; se algum passar a ser, o motivo deve aparecer em texto.
- **Labels.** Todo `input`, `select` e `textarea` tem um `<label for="<id>">` com texto visível. Os `id` são fixos e únicos por página (por exemplo `campo-titulo`, `filtro-status`, `busca`, `ordenacao`, `seletor-usuario`).
- **Erros de formulário.** `aria-invalid="true"` e `aria-describedby` apontando para a mensagem; foco no primeiro campo inválido; `role="alert"` apenas nos erros que não pertencem a um campo (solicitante, geral, gravação, recusa de ação, falha de carregamento).
- **Semântica.** Uma `header`, uma `nav`, um `main` (na casca), `form` no formulário de novo chamado, `button` para ações e `a` para navegação. Páginas são `<section>`.
- **Teclado.** Só elementos nativos (`a`, `button`, `input`, `select`, `textarea`), sem `tabindex` positivo e sem `div` clicável. Tab, Shift+Tab, Enter e Espaço funcionam sem código extra. A verificação é manual (percorrer cada rota só com o teclado).
- **Sem `style` inline.** Estados são classes CSS. Nenhum componente define `element.style`.
- **Idioma.** `lang="pt-BR"` já está em `index.html`. Todos os textos de interface são em português.

## Testing Strategy

**Abordagem dupla.** Testes de exemplo para estrutura de DOM, integração e mensagens; testes parametrizados (as propriedades acima) para regras. Os dois tipos usam as regras de `structure.md`:

- Casos em **listas fixas**, sem `Math.random`; **`it.each`** em vez de laço dentro de um único `it` (nada de `for`, `while` ou `forEach` dentro de `it`).
- Cada teste deve **falhar se a regra que ele cobre for removida ou invertida**. Exemplos: o teste de Críticos no topo falha se o ranking de prioridade for removido; o teste de recusa falha se `atualizar` for chamado mesmo com `sucesso: false`; o teste de acento falha se `normalizarTexto` deixar de remover diacríticos; o teste de visibilidade falha se o botão ignorar `podeExecutar`.
- Antes de cada commit: `npm run format && npm run lint && npm test`.

**Ambiente.** Testes de `src/domain`, `src/services` e `src/session` rodam em Node. Testes de `src/components` e `src/pages` começam com `// @vitest-environment jsdom`. Cada teste de DOM limpa `document.body` (`document.body.replaceChildren()`) antes de montar.

**Determinismo.**

- `src/testes/auxiliares.js` (não é um `*.test.js`) exporta `criarArmazenamentoEmMemoria()` (objeto com `getItem`, `setItem`, `removeItem`) e `criarChamadoDeTeste(sobrescritas)`, que monta um Chamado completo com datas fixas e id definido.
- Os testes criam `criarRepositorioChamadosLocalStorage(armazenamentoEmMemoria)` e `criarSessao(armazenamentoEmMemoria)`. Um espião em `Storage.prototype.getItem` e `Storage.prototype.setItem` confirma 0 leituras e 0 escritas no `localStorage` real durante os testes de páginas.
- `obterDataAtual` é sempre `() => new Date('2025-03-10T12:00:00Z')` (ou outra data fixa do teste). Datas exibidas são comparadas com `formatarDataHora(data, 'UTC')` (testes do formato) ou com os getters locais (testes de card e detalhe), e por isso não dependem do fuso da máquina.
- `navegar` é `vi.fn()`. O roteador é testado chamando `renderizar()` depois de atribuir `janela.location.hash`, em vez de esperar o evento `hashchange`.
- `crypto.randomUUID()` é usado pelo repositório; o primeiro teste de integração com jsdom confirma que existe no ambiente (o Node já o fornece).

**Testes por módulo (resumo).**

| Módulo | Cobertura |
|---|---|
| `normalizar-texto`, `filtragem-chamados`, `ordenacao-chamados` | Properties 6 a 11 e os casos obrigatórios do Requirement 17.10 e 17.11 (filtros combinados, busca com filtros, lista vazia, especiais, acentos nos dois sentidos, Críticos no topo nas duas ordenações, ordem por data, estabilidade, não mutação) |
| `rotas` | Properties 1 e 2 |
| `formatacao` | Property 3 |
| `elemento` | Property 5 (parte do helper), atributos `on*`, `true`/`false`/`null` |
| `badges`, `card-chamado`, `lista-chamados` | Properties 2 a 5, responsável `null`, um link por card, ordem preservada |
| `seletor-usuario`, `casca` | Property 17 e exemplos: opções iguais à lista, `selecionarUsuario` chamado uma vez por mudança, links Lista e Novo, um `main`, sem campo de texto nem senha |
| `formulario-novo-chamado`, `pagina-novo` | Property 13 e exemplos: estrutura e labels, `criarChamado` uma vez, `salvar` uma vez e navegação para o hash do id salvo, falha de `salvar`, erro de `solicitante` e de `dataAtual`, cancelar |
| `barra-controles`, `pagina-lista` | Property 12 e exemplos: opções "Todos/Todas", estado inicial, ordenação padrão, erro de `listarTodos`, estado vazio |
| `acoes-status`, `detalhe-chamado`, `pagina-detalhe` | Properties 14, 15, 16 e exemplos: responsável "Sem responsável", contagem de comentários sem campo de comentar, não encontrado, erro de leitura, link para a lista, troca de usuário |
| `roteador`, `aplicacao` | Property 18 e exemplos: rota inicial, hash válido já na URL, rota inválida com links, `lang="pt-BR"` em `index.html` lido do arquivo |

**Mapeamento dos requisitos aos testes.** Todo requisito é coberto por ao menos uma propriedade (P) ou um teste de exemplo (E). Critérios sem teste automatizado estão marcados.

| Requirement | Cobertura |
|---|---|
| 1 (Roteamento) | P1, P2, P18; E: `#app` carrega com hash válido, links Lista e Novo em todas as páginas, página "não encontrada" |
| 2 (Seletor e perfil) | P17, P18; E: opções iguais à lista, `selecionarUsuario` uma vez por mudança, label visível, sem login |
| 3 (Badges) | P4 |
| 4 (Card) | P2, P3, P4, P5; E: responsável `null`, um link por card |
| 5 (Lista) | P12, P5; E: lista vazia, erro de leitura em `role="alert"`, espião em `Storage.prototype` (5.6 e 5.7 também por revisão de código) |
| 6 (Formulário) | P13; E: estrutura, labels, solicitante somente leitura, `criarChamado` uma vez, `salvar` e navegação, falha de `salvar`, opção inicial, cancelar |
| 7 (Erros) | P13, P5; E: erro de `solicitante` e de `dataAtual` em `role="alert"` sem mover o foco |
| 8 (Domínio novo) | P10, P11, P6, P8; 8.1 pela existência dos arquivos de teste; 8.7 por revisão (comparações usam as constantes) |
| 9 (Filtros) | P7, P8, P12; E: opções e labels da barra, estado inicial |
| 10 (Busca) | P6, P9, P7, P8, P12 |
| 11 (Ordenação) | P10, P12; E: seletor com duas opções e padrão "Mais antigo primeiro" |
| 12 (Detalhe) | P3, P5; E: campos exibidos, responsável `null`, contagem de comentários sem entrada de comentário, `null` e erro de `buscarPorId`, link para a lista |
| 13 (Ações por perfil) | P14, P15, P18; E: mensagem de Fechado, troca de usuário atualiza os botões |
| 14 (Persistência e recusas) | P15, P16; E: lista reflete a gravação |
| 15 (XSS) | P5, P2, P1; regra de lint para 15.2 (verificação manual inicial descrita acima) |
| 16 (Estilo e acessibilidade) | P13; E: `lang`, labels com `for`/`id`, um `main`, ausência de atributo `style`; 16.2, 16.3, 16.7 e 16.9 são verificados manualmente (tabela de contraste e navegação por teclado) |
| 17 (Testes e dependências) | Processo: jsdom em `devDependencies`, `it.each` com listas fixas, 0 acessos ao `localStorage` real, `format`, `lint` e `test` com saída 0 |

## Decisões e trade-offs

1. **Ocultar botões em vez de desabilitá-los.** O requisito 13.6 manda omitir. Botão desabilitado exigiria texto explicando o motivo (16.9) e ocuparia espaço para o Solicitante, que nunca poderá usá-lo. A mensagem de perfil (2.6) já explica a ausência. O que se perde: o Solicitante não vê quais ações existem.
2. **Redesenhar só a parte que depende do dado, e não a página inteira.** A lista redesenha apenas a região de resultados, para manter o foco e o texto do campo de busca. Em troca, a página precisa guardar `estado` e `chamadosLidos`. Redesenhar a página inteira seria mais simples, mas apagaria o foco a cada tecla digitada e obrigaria a ler o repositório de novo (proibido por 9.7).
3. **Páginas se inscrevem na sessão e devolvem `destruir`.** O roteador não precisa conhecer o que cada página observa, e a limpeza é um contrato único (`Pagina.destruir`). A alternativa (o roteador reconstruir a página a cada troca de usuário) perderia filtros, busca e valores do formulário. O custo: cada página que depende do perfil precisa lembrar de cancelar a inscrição; a Property 18 protege isso.
4. **Casca dentro de `#app`, página dentro do `main`.** O requisito 1.4 diz que `#app` contém exatamente uma página. A casca (header, nav, seletor) fica em `#app` e é compartilhada por todas as rotas (1.7, 2.5), e a página ocupa a única posição do `<main>`. É a leitura que permite o seletor e os links em todas as páginas sem duplicá-los.
5. **Tabela de ações (`ACOES_DE_STATUS`).** Uma tabela única liga botão, ação de permissão, status e função de domínio. É mais fácil de explicar em entrevista do que quatro blocos `if`, e o teste cobre a tabela inteira. A interface continua sem regra própria: só repassa `podeExecutar` e o status.
6. **`interpretarHash` em `src/components/rotas.js`.** Fica ao lado dos componentes que montam links (o card) para respeitar `pages -> components -> domain` sem dependência circular. Não está em `domain` porque rota é conceito de interface, não regra de negócio.
7. **`Ordenacao` em `ordenacao-chamados.js`.** Evita alterar `constantes.js` (código já entregue e aprovado). Se outro módulo precisar da constante no futuro, ela pode migrar em um PR próprio.
8. **Formato de data montado com `formatToParts`.** Evita depender da vírgula que algumas versões do ICU inserem entre data e hora em `pt-BR`. Custa algumas linhas a mais e dá um resultado idêntico em qualquer ambiente.
9. **Lint em vez de teste que lê arquivos, para proibir `innerHTML`.** Ver seção de segurança.
10. **Ambiente jsdom por arquivo, e não global.** Ver seção de estrutura.
11. **Erros inesperados de criar página caem em "não encontrada".** Evita tela em branco. A falha continua visível no console do navegador e não é escondida em testes.
12. **Limitação conhecida (Spec C).** Sem comentários na interface, o Atendente não consegue resolver um chamado Em andamento: a mensagem do domínio aparece. Isso é esperado e documentado nos requisitos.
