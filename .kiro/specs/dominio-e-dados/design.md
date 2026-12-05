# Documento de Design

## Overview

Esta spec implementa a base de domínio e dados do Painel de Chamados (PRs 4 a 7 do plano, seção 7; regras de negócio da seção 2). O resultado é um conjunto de módulos puros e testáveis, sem nenhuma interface gráfica:

- `src/domain`: modelo do Chamado, validações, regras de status e permissões, todas como funções puras.
- `src/services`: contrato do repositório (JSDoc) e sua implementação em localStorage, únicos pontos de acesso aos dados dos Chamados.
- `src/session`: lista fixa de usuários de demonstração e sessão do usuário atual, com persistência própria (apenas o nome do usuário atual).

Nenhuma biblioteca nova é adicionada. `package.json` já tem Vitest; não há biblioteca de testes baseados em propriedade (como `fast-check`) nas dependências, e esta spec não a introduz. Por isso, as propriedades descritas abaixo são implementadas como **testes parametrizados do Vitest** (`it.each` / `test.each` com listas de casos gerados em código, usando `Math.random` com várias repetições quando o espaço de entrada é grande), e não com uma lib de PBT dedicada. Essa decisão e a forma de registrá-la em código estão detalhadas na seção "Testing Strategy".

A spec preserva, em toda função de `Regras_de_Status`, a ordem de precedência fixada no Requirement 9.8: **1) permissão do perfil, 2) validade da transição de status, 3) regra de comentário**. Uma recusa por permissão nunca deixa a execução chegar às checagens de transição ou de comentário.

## Architecture

```mermaid
flowchart TD
    subgraph dominio [src/domain]
        modelo[modelo-chamado.js]
        validacao[validacao-chamado.js]
        constantes[constantes.js]
        permissoes[permissoes.js]
        status[regras-status.js]
    end
    subgraph services [src/services]
        contrato[repositorio-chamados.js - contrato JSDoc]
        localStorageRepo[repositorio-chamados-local-storage.js]
    end
    subgraph session [src/session]
        usuarios[usuarios-demo.js]
        sessao[sessao.js]
    end

    modelo --> validacao
    modelo --> constantes
    status --> constantes
    status --> permissoes
    permissoes --> constantes
    localStorageRepo -. implementa .-> contrato
    sessao --> usuarios
    sessao --> constantes
    sessao -. consulta .-> permissoes

    futuro[futuro: src/components e src/pages] -. usam .-> modelo
    futuro -. usam .-> status
    futuro -. usam .-> contrato
    futuro -. usam .-> sessao
```

Regras de dependência:

- `src/domain` não importa nada de `src/services` nem de `src/session`, e não acessa DOM ou `localStorage`.
- `src/services` não importa de `src/session`, mas pode importar tipos/constantes de `src/domain` (ex.: usar `Status.ABERTO` ao documentar o contrato).
- `src/session` importa de `src/domain` (constantes de `Perfil` e a função de permissões), mas não importa de `src/services` (a sessão não guarda dados de Chamados).
- Nenhum módulo fora de `src/services` acessa `localStorage` para dados de Chamados; nenhum módulo fora de `src/session` acessa o armazenamento do navegador para o usuário atual.

## Components and Interfaces

### Estrutura de arquivos por PR

```
src/
├── domain/
│   ├── constantes.js                  # PR 4 — Perfil, Status, Categoria, Prioridade, Acao
│   ├── constantes.test.js
│   ├── modelo-chamado.js              # PR 4 — criarChamado
│   ├── modelo-chamado.test.js
│   ├── validacao-chamado.js           # PR 4 — validarChamado e validadores de campo
│   ├── validacao-chamado.test.js
│   ├── permissoes.js                  # PR 5 — permiteAcao(perfil, acao)
│   ├── permissoes.test.js
│   ├── regras-status.js               # PR 5 — mudarStatus, reabrirChamado, assumirChamado
│   ├── regras-status.test.js
│   └── exemplo.test.js                # removido no PR 4, quando o 1º teste real existir
├── services/
│   ├── repositorio-chamados.js        # PR 6 — contrato (JSDoc) + fábrica de id
│   ├── repositorio-chamados-local-storage.js   # PR 6 — implementação localStorage
│   └── repositorio-chamados-local-storage.test.js
└── session/
    ├── usuarios-demo.js               # PR 7 — Lista_de_Usuarios fixa
    ├── usuarios-demo.test.js
    ├── sessao.js                      # PR 7 — criarSessao(armazenamento)
    └── sessao.test.js
```

Cada arquivo de teste fica ao lado do módulo testado, conforme `structure.md`. `src/domain/exemplo.test.js` é removido no commit em que o primeiro teste real do domínio (`constantes.test.js` ou `modelo-chamado.test.js`) é adicionado e passa (Requirement 14.7).

### `src/domain/constantes.js`

```js
/** @typedef {'Solicitante' | 'Atendente'} Perfil */
/** @type {{ SOLICITANTE: 'Solicitante', ATENDENTE: 'Atendente' }} */
export const Perfil = { SOLICITANTE: 'Solicitante', ATENDENTE: 'Atendente' };

/** @typedef {'Aberto' | 'Em andamento' | 'Resolvido' | 'Fechado'} Status */
/** @type {{ ABERTO: Status, EM_ANDAMENTO: Status, RESOLVIDO: Status, FECHADO: Status }} */
export const Status = {
  ABERTO: 'Aberto',
  EM_ANDAMENTO: 'Em andamento',
  RESOLVIDO: 'Resolvido',
  FECHADO: 'Fechado',
};

/** Ordem de avanço usada pelas Regras_de_Status (Requirement 5.1). @type {Status[]} */
export const ORDEM_STATUS = [Status.ABERTO, Status.EM_ANDAMENTO, Status.RESOLVIDO, Status.FECHADO];

/** @typedef {'Hardware' | 'Software' | 'Rede' | 'Acesso' | 'Outros'} Categoria */
/** @type {Categoria[]} */
export const CATEGORIAS = ['Hardware', 'Software', 'Rede', 'Acesso', 'Outros'];

/** @typedef {'Baixa' | 'Média' | 'Alta' | 'Crítica'} Prioridade */
/** @type {Prioridade[]} */
export const PRIORIDADES = ['Baixa', 'Média', 'Alta', 'Crítica'];

/** @typedef {'assumir' | 'mudarStatus' | 'fechar'} Acao */
/** @type {{ ASSUMIR: Acao, MUDAR_STATUS: Acao, FECHAR: Acao }} */
export const Acao = { ASSUMIR: 'assumir', MUDAR_STATUS: 'mudarStatus', FECHAR: 'fechar' };
```

Todas as comparações de Perfil, Status e Acao em `src/domain` e `src/session` usam essas constantes (`===`), nunca literais de texto repetidos (Requirement 9.9).

### `src/domain/modelo-chamado.js`

```js
/**
 * @typedef {Object} Comentario
 * @property {string} autor
 * @property {string} texto
 * @property {Date} data
 */

/**
 * @typedef {Object} Chamado
 * @property {string|null} id            // atribuído pelo Repositorio; null até ser salvo
 * @property {string} titulo
 * @property {string} descricao
 * @property {Categoria} categoria
 * @property {Prioridade} prioridade
 * @property {Status} status
 * @property {string} solicitante        // nome do Usuario_Atual no momento da criação
 * @property {string|null} responsavel
 * @property {Date} dataCriacao
 * @property {Date} dataAtualizacao
 * @property {Comentario[]} comentarios
 */

/**
 * @typedef {Object} DadosNovoChamado
 * @property {string} titulo
 * @property {string} descricao
 * @property {Categoria} categoria
 * @property {Prioridade} prioridade
 * @property {string} solicitante
 */

/**
 * @typedef {Object} ResultadoCriacao
 * @property {boolean} sucesso
 * @property {Chamado} [chamado]           // presente somente quando sucesso === true
 * @property {Erro[]} [erros]              // presente somente quando sucesso === false
 */

/** @typedef {Object} Erro
 * @property {string} campo
 * @property {string} mensagem
 */

/**
 * Cria um novo Chamado a partir dos dados informados, validando-os antes.
 * Função pura: não lê o relógio, não muta `dados` nem `dataAtual`.
 *
 * @param {DadosNovoChamado} dados
 * @param {Date} dataAtual
 * @returns {ResultadoCriacao}
 */
export function criarChamado(dados, dataAtual) {}
```

Comportamento (Requirement 1, 2, 3, 4):

- Chama `validarChamado(dados)`. Se houver erros, devolve `{ sucesso: false, erros }` sem tocar em `dataAtual`.
- Valida `dataAtual` separadamente (deve ser instância de `Date` com `getTime()` não `NaN`); se inválida, devolve `{ sucesso: false, erros: [{ campo: 'dataAtual', mensagem: '...' }] }`.
- Se tudo é válido, devolve `{ sucesso: true, chamado: { id: null, titulo: dados.titulo.trim(), descricao: dados.descricao, categoria, prioridade, status: Status.ABERTO, solicitante: dados.solicitante.trim(), responsavel: null, dataCriacao: dataAtual, dataAtualizacao: dataAtual, comentarios: [] } }`.

### `src/domain/validacao-chamado.js`

```js
/**
 * Valida os dados de um novo Chamado.
 * Função pura: não muta `dados`.
 *
 * @param {DadosNovoChamado} dados
 * @returns {Erro[]} lista de erros, um por campo inválido; vazia quando os dados são válidos
 */
export function validarChamado(dados) {}

/** @param {unknown} titulo @returns {Erro|null} */
export function validarTitulo(titulo) {}

/** @param {unknown} descricao @returns {Erro|null} */
export function validarDescricao(descricao) {}

/** @param {unknown} categoria @returns {Erro|null} */
export function validarCategoria(categoria) {}

/** @param {unknown} prioridade @returns {Erro|null} */
export function validarPrioridade(prioridade) {}

/** @param {unknown} solicitante @returns {Erro|null} */
export function validarSolicitante(solicitante) {}
```

`validarChamado` chama os cinco validadores de campo e concatena os erros não nulos (nunca para no primeiro erro — Requirement 4.9). Cada validador de campo devolve exatamente `null` (válido) ou um `Erro` (inválido), nunca lança exceção.

### `src/domain/permissoes.js`

```js
/**
 * Indica se um Perfil pode executar uma Acao, independentemente do estado do Chamado.
 * Função pura.
 *
 * @param {Perfil} perfil
 * @param {Acao} acao
 * @returns {boolean} verdadeiro somente quando perfil === Perfil.ATENDENTE e acao é uma Acao válida
 */
export function permiteAcao(perfil, acao) {}
```

Para perfil ou ação ausentes/inválidos, devolve `false` sem lançar erro (Requirement 9.7). É a mesma função que `src/session` chamará para a interface consultar ações permitidas (Requirement 9.6, 13.8).

### `src/domain/regras-status.js`

```js
/**
 * @typedef {Object} ResultadoTransicao
 * @property {boolean} sucesso
 * @property {Chamado} [chamado]    // novo objeto, presente quando sucesso === true
 * @property {string} [motivo]      // mensagem em português, presente quando sucesso === false
 */

/**
 * @typedef {Object} Usuario
 * @property {string} nome
 * @property {Perfil} perfil
 */

/**
 * Muda o Status de um Chamado para o próximo da ORDEM_STATUS, respeitando a regra de
 * comentário ao resolver. Não cobre reabertura (ver `reabrirChamado`).
 * Função pura: devolve um novo Chamado em caso de sucesso; nunca muta `chamado`.
 *
 * Ordem de checagem: 1) permissão do perfil, 2) validade da transição, 3) regra de comentário.
 *
 * @param {Chamado} chamado
 * @param {Status} statusDestino
 * @param {Perfil} perfil
 * @param {Date} dataAtual
 * @returns {ResultadoTransicao}
 */
export function mudarStatus(chamado, statusDestino, perfil, dataAtual) {}

/**
 * Reabre um Chamado Resolvido, devolvendo-o para Em andamento.
 * Função pura: devolve um novo Chamado em caso de sucesso; nunca muta `chamado`.
 *
 * Ordem de checagem: 1) permissão do perfil, 2) chamado está Resolvido.
 *
 * @param {Chamado} chamado
 * @param {Perfil} perfil
 * @param {Date} dataAtual
 * @returns {ResultadoTransicao}
 */
export function reabrirChamado(chamado, perfil, dataAtual) {}

/**
 * Atribui o Chamado Aberto ao Usuario informado, mudando o Status para Em andamento.
 * Função pura: devolve um novo Chamado em caso de sucesso; nunca muta `chamado` nem `usuario`.
 *
 * Ordem de checagem: 1) permissão do perfil do usuário, 2) usuário válido, 3) chamado está Aberto.
 *
 * @param {Chamado} chamado
 * @param {Usuario} usuario
 * @param {Date} dataAtual
 * @returns {ResultadoTransicao}
 */
export function assumirChamado(chamado, usuario, dataAtual) {}
```

Notas de implementação comuns às três funções (Requirements 5, 6, 7, 8, 9, 10):

1. **Permissão primeiro**: cada função chama `permiteAcao(perfil, Acao.X)` antes de qualquer outra checagem. Se falso, devolve `{ sucesso: false, motivo: '...' }` imediatamente — mesmo que a transição também seria invalida ou falte comentário (Requirement 9.8).
2. **Fechado é absorvente**: se `chamado.status === Status.FECHADO`, qualquer uma das três funções recusa, com motivo que menciona que o Chamado está Fechado (Requirement 7.1, 7.2), depois de passar pela checagem de permissão.
3. **Transição válida**: `mudarStatus` aceita somente `statusDestino` igual ao próximo de `chamado.status` em `ORDEM_STATUS`. Qualquer outro destino (incluindo valores fora de `Status`) é recusado.
4. **Regra de comentário**: só é avaliada quando a transição seria de `Status.EM_ANDAMENTO` para `Status.RESOLVIDO`. Trata `chamado.comentarios` ausente/nulo/não-lista como lista vazia (Requirement 10.3).
5. **dataAtual obrigatória**: as três funções lançam erro em português se `dataAtual` não é uma `Date` válida (Requirement 14.3) — essa é uma falha de uso da API, não uma "recusa de negócio", por isso lança exceção em vez de devolver `ResultadoTransicao`.
6. Em sucesso, devolvem um novo objeto `Chamado` (spread do original) com `status`/`responsavel` atualizados conforme a ação e `dataAtualizacao: dataAtual`; todos os demais campos (incluindo `comentarios`, por referência ou cópia rasa) permanecem iguais aos do `chamado` recebido.
7. Em recusa, o `chamado` recebido não é alterado (nem clonado) e nenhum campo seu é tocado.

### `src/services/repositorio-chamados.js` (contrato)

```js
/**
 * Contrato do repositório de Chamados. Qualquer implementação (localStorage, API no
 * futuro etc.) deve expor estas quatro operações.
 * @typedef {Object} RepositorioChamados
 * @property {() => Chamado[]} listarTodos
 *   Devolve todos os Chamados armazenados. Lista vazia quando não há nenhum.
 *   @throws {Error} em falha de armazenamento (dados ilegíveis, storage indisponível).
 * @property {(id: string) => Chamado|null} buscarPorId
 *   Devolve o Chamado com esse id, ou `null` quando não existe nenhum com esse id.
 *   @throws {Error} em falha de armazenamento.
 * @property {(dados: Omit<Chamado, 'id'>) => Chamado} salvar
 *   Atribui um novo id (diferente de todos os já armazenados), grava e devolve o
 *   Chamado completo, já com o id.
 *   @throws {Error} em falha de armazenamento.
 * @property {(chamado: Chamado) => Chamado} atualizar
 *   Grava o Chamado informado (identificado por `chamado.id`) substituindo a versão
 *   armazenada, e devolve o Chamado atualizado.
 *   @throws {Error} quando não existe Chamado com esse id ("Chamado não encontrado").
 *   @throws {Error} em falha de armazenamento.
 */
```

### `src/services/repositorio-chamados-local-storage.js`

```js
/**
 * Cria um RepositorioChamados que persiste no localStorage (ou em um Storage
 * compatível informado), sob uma única chave da aplicação.
 *
 * @param {Storage} [armazenamento] padrão: `window.localStorage`
 * @returns {RepositorioChamados}
 */
export function criarRepositorioChamadosLocalStorage(armazenamento) {}
```

Comportamento (Requirement 11, 12):

- Chave única, por exemplo `'painel-de-chamados:chamados'`.
- `listarTodos()`: lê a chave; se ausente, devolve `[]` sem criar a chave; se presente mas não é JSON válido, lança `Error('Os dados armazenados estão corrompidos.')`; caso contrário, faz o parse e **revive** `dataCriacao`, `dataAtualizacao` e `comentarios[].data` de string ISO para `Date` antes de devolver.
- `salvar(dados)`: lê a coleção atual (mesma lógica acima), gera um id novo (ver abaixo), grava a coleção com o novo Chamado serializado (datas como `toISOString()`), e devolve o Chamado com o id atribuído. Se o `setItem` lançar (cota excedida, indisponível), a função relança `Error('Falha ao gravar os dados dos chamados.')` sem ter alterado o conteúdo gravado previamente (a escrita é a última etapa, então uma falha no `setItem` não deixa a chave num estado intermediário).
- `atualizar(chamado)`: lê a coleção, localiza por `id`; se não achar, lança `Error('Chamado não encontrado.')` sem tocar na coleção gravada; caso contrário, substitui a entrada e grava a coleção inteira, devolvendo o Chamado.
- **Geração de id**: usa `crypto.randomUUID()` (disponível nos navegadores alvo e no Node usado pelo Vitest, sem dependência nova) para garantir unicidade mesmo entre instâncias diferentes do repositório sobre o mesmo armazenamento (Requirement 12.8).
- A implementação de armazenamento em memória usada nos testes (um objeto que implementa `getItem`/`setItem`/`removeItem` como a interface `Storage`) fica dentro do próprio arquivo de teste, para não exigir nenhuma dependência nova de mocking.

### `src/session/usuarios-demo.js`

```js
/** @typedef {import('../domain/modelo-chamado.js').Usuario} Usuario */

/**
 * Lista fixa de usuários de demonstração (Requirement 15). Congelada para que a
 * interface não possa alterá-la.
 * @type {ReadonlyArray<Usuario>}
 */
export const LISTA_DE_USUARIOS = Object.freeze([
  Object.freeze({ nome: 'Ana', perfil: Perfil.SOLICITANTE }),
  Object.freeze({ nome: 'Carlos', perfil: Perfil.ATENDENTE }),
  Object.freeze({ nome: 'Beatriz', perfil: Perfil.SOLICITANTE }),
  Object.freeze({ nome: 'Diego', perfil: Perfil.ATENDENTE }),
]);
```

### `src/session/sessao.js`

```js
/**
 * @typedef {Object} Sessao
 * @property {() => Usuario} obterUsuarioAtual
 * @property {(nome: string) => void} selecionarUsuario   // nome deve existir em LISTA_DE_USUARIOS
 * @property {() => Perfil} obterPerfilAtual
 * @property {(acao: Acao) => boolean} podeExecutar        // delega para permiteAcao(perfil, acao)
 * @property {(ouvinte: (usuario: Usuario) => void) => () => void} aoMudarUsuario  // devolve função de cancelar inscrição
 */

/**
 * Cria uma Sessao. Lê o usuário guardado no `armazenamento` ao ser criada; se ausente,
 * inválido ou a leitura falhar, usa o primeiro Solicitante de LISTA_DE_USUARIOS.
 *
 * @param {Storage} [armazenamento] padrão: `window.localStorage`
 * @returns {Sessao}
 */
export function criarSessao(armazenamento) {}
```

Comportamento (Requirement 13):

- Chave própria, por exemplo `'painel-de-chamados:usuario-atual'`, guardando somente o nome (texto puro, sem JSON de objeto).
- Na criação: tenta `armazenamento.getItem(chave)`; se lançar, captura o erro e segue como se o valor estivesse ausente. Se o valor lido não é exatamente (`===`, sensível a caixa) o nome de um usuário em `LISTA_DE_USUARIOS`, usa o primeiro Solicitante da lista.
- `selecionarUsuario(nome)`: localiza o usuário em `LISTA_DE_USUARIOS` por nome; se encontrado e diferente do atual, atualiza o estado interno, tenta gravar no `armazenamento` (ignorando silenciosamente falha de escrita, mantendo o valor em memória) e notifica cada ouvinte registrado exatamente uma vez, passando o novo usuário.
- `obterPerfilAtual()`: devolve `obterUsuarioAtual().perfil` — nunca guarda perfil em separado.
- `podeExecutar(acao)`: devolve `permiteAcao(obterPerfilAtual(), acao)`, delegando inteiramente ao domínio (Requirement 13.8), sem lógica de permissão própria em `src/session`.
- `aoMudarUsuario(ouvinte)`: registra o ouvinte numa lista interna e devolve uma função que o remove.
- Os requisitos de tempo (até 100 ms, Requirement 13.2 e 13.7) são satisfeitos por construção, já que a implementação é síncrona; não há checagem de tempo em runtime nem teste de performance nesta spec.

## Data Models

Os tipos `Chamado`, `Comentario`, `Usuario`, `Erro`, `ResultadoCriacao` e `ResultadoTransicao` estão definidos via JSDoc nas seções de componentes acima (principalmente em `modelo-chamado.js` e `regras-status.js`) e são reaproveitados por `validacao-chamado.js`, `repositorio-chamados.js` e `sessao.js` através de `@typedef`/`import(...)`. Não há um arquivo de "modelo" separado em `src/services` ou `src/session`: cada módulo importa os tipos de onde fazem sentido por dependência (domínio é a fonte da verdade para `Chamado`, `Usuario`, `Perfil`, `Status`).

Formato padronizado de resultado, usado em todo o domínio:

- **Validação de campo**: `null` (válido) ou `{ campo, mensagem }` (inválido).
- **Criação de chamado**: `{ sucesso: true, chamado }` ou `{ sucesso: false, erros: Erro[] }`.
- **Ações sobre status** (`mudarStatus`, `reabrirChamado`, `assumirChamado`): `{ sucesso: true, chamado }` ou `{ sucesso: false, motivo: string }`.

Esse padrão evita exceções para recusas de regra de negócio (reservando exceções para erros de uso da API, como `dataAtual` ausente) e dá à futura interface um formato único e previsível para checar `sucesso` antes de ler `chamado`/`erros`/`motivo`.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

**Nota sobre a ferramenta de teste**: `package.json` não tem nenhuma biblioteca de testes baseados em propriedade (como `fast-check`), e `tech.md` pede para não adicionar dependências sem justificar e pedir confirmação. Por isso, nenhuma é adicionada nesta spec. Cada propriedade abaixo é implementada como um **teste parametrizado do Vitest**: uma função geradora local (sem dependência nova) produz N casos (N ≥ 100 quando o espaço de entrada é grande o bastante para fazer sentido; menos quando o espaço é pequeno e finito, como listas de Status/Perfil, caso em que o teste cobre todas as combinações em vez de amostrar), e `it.each(casos)(...)` ou um laço `for` dentro de um único `it` roda a asserção para cada caso. Essa decisão está registrada aqui e repetida na seção "Testing Strategy".

Depois da análise de prework, as propriedades redundantes foram combinadas: os campos individuais do Chamado criado (status inicial, responsável nulo, comentários vazios, datas, id vazio) formam uma única Propriedade 1; a imutabilidade dos parâmetros em todas as ações do domínio (criação e Regras_de_Status) forma uma única Propriedade 10; a regra de "Fechado é absorvente" cobre tanto `mudarStatus` quanto `reabrirChamado` numa única Propriedade 8; a regra de comentário ao resolver (Requirements 5.5 e 10.1/10.2) forma uma única Propriedade 6.

### Property 1: Criação de chamado válido produz um Chamado completo e consistente

Para todo `dados: DadosNovoChamado` com todos os campos válidos (título com 5+ caracteres após trim, descrição não vazia após trim, categoria e prioridade pertencentes às listas fixas, solicitante não vazio após trim) e toda `dataAtual` válida, `criarChamado(dados, dataAtual)` devolve `{ sucesso: true, chamado }` em que `chamado.titulo === dados.titulo.trim()`, `chamado.descricao === dados.descricao`, `chamado.categoria === dados.categoria`, `chamado.prioridade === dados.prioridade`, `chamado.solicitante === dados.solicitante.trim()`, `chamado.status === Status.ABERTO`, `chamado.responsavel === null`, `chamado.id === null`, `chamado.comentarios` é uma lista vazia, e `chamado.dataCriacao === chamado.dataAtualizacao === dataAtual`.

**Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.9**

### Property 2: Dados inválidos nunca geram um Chamado, e geram exatamente um erro por campo inválido

Para todo `dados` em que um subconjunto não vazio de campos (título, descrição, categoria, prioridade, solicitante) é inválido e os demais são válidos, `criarChamado(dados, dataAtual)` devolve `{ sucesso: false, erros }` em que `erros.length` é igual à quantidade de campos inválidos em `dados`, com exatamente um erro por campo inválido (nenhum erro para os campos válidos) e nenhuma propriedade `chamado` presente no resultado.

**Validates: Requirements 1.7, 4.9**

### Property 3: Título válido nunca gera erro; título inválido sempre gera exatamente um erro de título

Para todo texto `titulo`, se `titulo.trim().length >= 5`, `validarTitulo(titulo)` devolve `null`. Se `titulo` é `undefined`, `null`, vazio ou só espaços, ou se `titulo.trim().length` está entre 1 e 4, ou se `titulo` não é do tipo texto, `validarTitulo(titulo)` devolve um objeto `Erro` com `campo === 'titulo'` e `mensagem` não vazia em português.

**Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5**

### Property 4: Descrição válida nunca gera erro; descrição inválida sempre gera exatamente um erro de descrição

Para todo valor `descricao`, se é texto com ao menos 1 caractere após remover espaços/tabs/quebras de linha do início e do fim, `validarDescricao(descricao)` devolve `null`; caso contrário (ausente, vazia, só espaços/tabs/quebras, ou tipo diferente de texto), devolve um `Erro` com `campo === 'descricao'` e mensagem em português adequada ao motivo (obrigatória vs. tipo errado).

**Validates: Requirements 3.1, 3.2, 3.3**

### Property 5: Categoria, prioridade e solicitante só são aceitos quando pertencem exatamente ao conjunto válido

Para toda `categoria`, `validarCategoria(categoria)` devolve `null` se e somente se `categoria` é identico (com distinção de maiúsculas/minúsculas e acentos) a um dos valores de `CATEGORIAS`; caso contrário devolve um `Erro` com `campo === 'categoria'`. Mesma propriedade para `validarPrioridade` com `PRIORIDADES`. Para todo `solicitante`, `validarSolicitante(solicitante)` devolve `null` se e somente se é texto com ao menos 1 caractere após trim; caso contrário devolve um `Erro` com `campo === 'solicitante'`.

**Validates: Requirements 4.3, 4.4, 4.5, 4.6, 4.7, 4.8**

### Property 6: Resolver um chamado exige ao menos um comentário, e só isso decide essa regra

Para todo `chamado` com `status === Status.EM_ANDAMENTO` (comentários tratados como lista vazia quando ausentes/nulos/não-lista) e todo `perfil === Perfil.ATENDENTE`, `mudarStatus(chamado, Status.RESOLVIDO, perfil, dataAtual)` tem sucesso se e somente se `chamado.comentarios` (normalizado) tem 1 ou mais itens; quando recusado por esse motivo, o `motivo` menciona a falta de comentário.

**Validates: Requirements 5.2, 5.5, 10.1, 10.2, 10.3**

### Property 7: Transição de status só é aceita quando o destino é o próximo da ordem, ou é a reabertura de um Resolvido

Para todo par (`statusAtual`, `statusDestino`) dentre os 4 valores de `Status`, e todo `perfil === Perfil.ATENDENTE`: `mudarStatus(chamado, statusDestino, perfil, dataAtual)` com `chamado.status === statusAtual` só pode ter sucesso quando `statusDestino` é o item imediatamente seguinte a `statusAtual` em `ORDEM_STATUS` (sujeito à Property 6, quando aplicável); para qualquer outro par, incluindo `statusDestino` fora de `Status`, o resultado é sempre `{ sucesso: false, motivo }` com `motivo` em português.

**Validates: Requirements 5.1, 5.3, 5.4**

### Property 8: Chamado Fechado nunca muda de status nem é reaberto, para nenhum perfil

Para todo `chamado` com `status === Status.FECHADO`, todo `statusDestino` em `Status`, e todo `perfil` em `Perfil`: `mudarStatus(chamado, statusDestino, perfil, dataAtual)` e `reabrirChamado(chamado, perfil, dataAtual)` sempre devolvem `{ sucesso: false, motivo }` com `motivo` indicando que o Chamado está Fechado, e o `chamado` recebido permanece com `status === Status.FECHADO` e a mesma `dataAtualizacao`.

**Validates: Requirements 7.1, 7.2**

### Property 9: Reabrir só é aceito para um Chamado Resolvido e por um Atendente; o resultado preserva responsável, comentários e data de criação

Para todo `chamado` e todo `perfil`: `reabrirChamado(chamado, perfil, dataAtual)` tem sucesso se e somente se `perfil === Perfil.ATENDENTE` e `chamado.status === Status.RESOLVIDO`; quando tem sucesso, o `chamado` devolvido tem `status === Status.EM_ANDAMENTO`, `dataAtualizacao === dataAtual`, e os mesmos `responsavel`, `comentarios` e `dataCriacao` do `chamado` recebido.

**Validates: Requirements 6.1, 6.2, 6.3, 6.4, 6.5, 9.1**

### Property 10: Toda ação do domínio devolve um novo objeto e nunca modifica os parâmetros recebidos

Para toda chamada a `criarChamado`, `mudarStatus`, `reabrirChamado` ou `assumirChamado`, com sucesso ou recusa: uma cópia profunda feita antes da chamada de cada argumento mutável (`dados`/`chamado`/`usuario`) é idêntica ao argumento após a chamada; e, em caso de sucesso, o `chamado` devolvido é um objeto diferente (`!==`) do `chamado` recebido, exceto por `status`, `responsavel` e `dataAtualizacao`, que podem diferir conforme a ação.

**Validates: Requirements 1.10, 5.6, 5.7, 5.8, 6.1, 8.3, 8.6, 8.7**

### Property 11: Assumir só é aceito para um Chamado Aberto, por um Atendente com Usuario válido, e define o responsável

Para todo `chamado`, todo `usuario: Usuario` e toda `dataAtual` válida: `assumirChamado(chamado, usuario, dataAtual)` tem sucesso se e somente se `usuario.perfil === Perfil.ATENDENTE`, `usuario.nome` é texto não vazio após trim, e `chamado.status === Status.ABERTO`; quando tem sucesso, o `chamado` devolvido tem `status === Status.EM_ANDAMENTO`, `responsavel === usuario.nome.trim()`, `dataAtualizacao === dataAtual`, e os demais campos (incluindo `dataCriacao` e `comentarios`) iguais aos do `chamado` recebido.

**Validates: Requirements 8.1, 8.2, 8.3, 8.4, 8.5, 9.1**

### Property 12: Somente o Atendente tem permissão para qualquer uma das três ações

Para todo `perfil` (incluindo valores ausentes, vazios, ou variações de caixa de "Atendente"/"Solicitante") e toda `acao` em `{ Acao.ASSUMIR, Acao.MUDAR_STATUS, Acao.FECHAR }`: `permiteAcao(perfil, acao)` devolve `true` se e somente se `perfil === Perfil.ATENDENTE` (comparação sensível a maiúsculas e minúsculas); para `acao` fora desse conjunto, ou `perfil`/`acao` ausentes, devolve sempre `false`, sem lançar erro.

**Validates: Requirements 9.4, 9.6, 9.7, 9.9**

### Property 13: A checagem de permissão sempre precede as checagens de transição e de comentário

Para todo `chamado` cuja transição/comentário também seria recusada por outro motivo (ex.: `statusDestino` inválido, ou resolver sem comentário), e todo `perfil !== Perfil.ATENDENTE`: o `motivo` devolvido por `mudarStatus`/`reabrirChamado`/`assumirChamado` é sempre o motivo de permissão, nunca o motivo de transição ou de comentário.

**Validates: Requirements 9.2, 9.3, 9.8**

### Property 14: Salvar um Chamado sempre atribui um id diferente de todos os já armazenados

Para toda sequência de N chamados válidos (N ≥ 2) salvos em sequência num mesmo armazenamento em memória — inclusive quando cada `salvar` é feito por uma nova instância do repositório sobre o mesmo armazenamento, simulando um recarregamento de página — todos os N ids atribuídos são dois a dois diferentes.

**Validates: Requirements 11.5, 12.8**

### Property 15: Salvar e depois ler reproduz o Chamado original (propriedade de ida e volta)

Para todo Chamado válido (incluindo uma lista de comentários com 0 ou mais itens, cada um com autor, texto e data), salvá-lo no repositório em localStorage e depois buscá-lo por id (ou listá-lo) devolve um Chamado profundamente igual ao original, com `dataCriacao`, `dataAtualizacao` e `comentarios[].data` como instâncias de `Date` com o mesmo valor em milissegundos, e os comentários na mesma ordem e com o mesmo conteúdo.

**Validates: Requirements 12.2, 12.3, 12.4**

### Property 16: Selecionar um usuário da lista persiste e sobrevive a uma nova instância da sessão sobre o mesmo armazenamento

Para todo usuário em `LISTA_DE_USUARIOS`, chamar `selecionarUsuario(usuario.nome)` numa `Sessao` e depois criar uma nova `Sessao` sobre o mesmo armazenamento faz com que `obterUsuarioAtual()` da nova sessão devolva esse mesmo usuário, e `obterPerfilAtual()` devolva `usuario.perfil`.

**Validates: Requirements 13.3, 13.4**

### Property 17: Valor de armazenamento inválido ou ausente sempre cai para o primeiro Solicitante da lista

Para todo texto `valorGuardado` que não é exatamente (sensível a maiúsculas/minúsculas) o nome de nenhum usuário em `LISTA_DE_USUARIOS` (incluindo texto vazio, e variações de caixa de nomes válidos), criar uma `Sessao` sobre um armazenamento cujo valor guardado é `valorGuardado` resulta em `obterUsuarioAtual()` igual ao primeiro usuário de `LISTA_DE_USUARIOS` com `perfil === Perfil.SOLICITANTE`.

**Validates: Requirements 13.5, 13.6**

### Property 18: Mudar de usuário notifica cada ouvinte registrado exatamente uma vez

Para toda sequência de registros de ouvintes (0 ou mais) seguida de uma chamada a `selecionarUsuario` com um nome diferente do usuário atual, cada ouvinte registrado é chamado exatamente uma vez, recebendo o novo usuário; ouvintes cancelados antes da chamada não são notificados.

**Validates: Requirements 13.7**

## Error Handling

Duas famílias de erro, com tratamento diferente:

1. **Recusa de regra de negócio** (dados inválidos, transição não permitida, falta de permissão, falta de comentário, usuário inválido ao assumir, chamado inexistente ao atualizar, dado corrompido no storage, falha ao gravar): nunca lançada como exceção pelas funções do domínio que decidem a ação (`criarChamado`, `mudarStatus`, `reabrirChamado`, `assumirChamado`) — é devolvida no formato `{ sucesso: false, erros | motivo }`, sempre com mensagem em português. Já no repositório (`src/services`), "chamado inexistente ao atualizar" e "falha de armazenamento" são lançados como `Error` (Requirement 11.4, 11.7, 11.8, 12.6, 12.7, 12.9), porque o repositório não tem um canal de retorno estruturado no contrato e essas são falhas de infraestrutura, não decisões de negócio a serem exibidas campo a campo.
2. **Erro de uso da API** (chamar uma função que depende de data sem uma `dataAtual` válida — Requirement 14.3): lançado como `Error` com mensagem em português, porque é um engano de quem chamou a função (um bug de integração), não uma situação de negócio esperada.

Em ambos os casos, nenhuma função do domínio deixa o sistema em estado parcial: ou a operação é concluída e um novo objeto é devolvido, ou nada é alterado.

Na Sessao, falhas de leitura/gravação no `armazenamento` (Requirement 13.12) são capturadas internamente (`try/catch`) e nunca propagadas: a sessão cai para o comportamento "sem valor guardado" (primeiro Solicitante) e continua funcionando em memória.

## Testing Strategy

**Abordagem dupla**: testes unitários para exemplos concretos, casos de borda e pontos de integração entre módulos; testes parametrizados para as propriedades universais da seção anterior. As duas camadas são complementares.

**Sobre testes baseados em propriedade**: nenhuma biblioteca de PBT (ex.: `fast-check`) é adicionada, pois isso exigiria uma dependência nova fora do que `package.json` já declara, o que `tech.md` pede para evitar sem justificar e pedir confirmação antes. Em vez disso:

- Cada propriedade (1 a 18) é implementada como um teste parametrizado do Vitest.
- Para espaços de entrada grandes (textos de tamanho/conteúdo variável, números, combinações de campos válidos/inválidos): uma função geradora local no próprio arquivo de teste (usando `Math.random` com uma semente fixa simples, ou apenas listas de casos manuscritos somadas a um laço de repetição) produz pelo menos 100 casos por execução do teste.
- Para espaços de entrada pequenos e finitos (os 4 valores de `Status`, os 2 valores de `Perfil`, as 3 `Acao`, os poucos usuários de `LISTA_DE_USUARIOS`): o teste cobre exaustivamente todas as combinações relevantes via `it.each`, sem precisar de 100 iterações, porque o espaço todo já está coberto.
- Cada teste parametrizado traz um comentário imediatamente acima, no formato: `// Feature: dominio-e-dados, Property N: <enunciado resumido>`, referenciando a propriedade correspondente no design.
- Essa limitação (testes parametrizados em vez de uma lib de PBT) é registrada em `docs/uso-de-ia.md` quando os testes forem escritos, para ficar claro na entrevista por que a escolha foi essa.

**Testes unitários (exemplos e bordas)**, um por módulo, cobrindo o que as propriedades não cobrem:

- `constantes.test.js`: `CATEGORIAS`, `PRIORIDADES` e `ORDEM_STATUS` têm exatamente os valores e a ordem esperados.
- `modelo-chamado.test.js`: `dataAtual` ausente ou inválida recusa a criação com mensagem em português (Requirement 1.8, edge case); um caso de criação bem-sucedida concreto, legível, para servir de documentação viva.
- `validacao-chamado.test.js`: casos de borda exatos — título com 4 e com 5 caracteres após trim; descrição só com tabs/quebras de linha.
- `regras-status.test.js`: `dataAtual` ausente lança erro (Requirement 14.3); um caso concreto de cada transição válida (Em andamento → Resolvido com comentário; Resolvido → Fechado; Resolvido → Em andamento).
- `permissoes.test.js`: tabela pequena e exaustiva (2 perfis × 3 ações, mais entradas inválidas) — cabe inteiramente em `it.each`, sem necessidade de 100 iterações (ver Property 12).
- `repositorio-chamados-local-storage.test.js`: chave ausente devolve lista vazia sem criar a chave (Requirement 12.5, edge case); conteúdo não-JSON lança erro de corrupção preservando o conteúdo (Requirement 12.6); atualizar id inexistente lança erro (Requirement 12.7); falha simulada no `setItem` (mock de `Storage` que lança) preserva o conteúdo anterior (Requirement 12.9).
- `usuarios-demo.test.js`: a lista tem ao menos 2 Solicitantes e 2 Atendentes, inclui "Ana" Solicitante e "Carlos" Atendente, todos os nomes são únicos e não vazios, todos os perfis são valores de `Perfil`, e a lista (e cada usuário) está congelada (`Object.isFrozen`).
- `sessao.test.js`: seletor oferece exatamente os usuários de `LISTA_DE_USUARIOS` na mesma ordem (Requirement 13.1); falha simulada de leitura no armazenamento não interrompe a criação da sessão e usa o primeiro Solicitante (Requirement 13.12); `obterUsuarioAtual().nome` é o valor usado como solicitante na criação de chamado e `obterUsuarioAtual()` é o valor usado para assumir, sem campo de nome livre (Requirement 13.13); `podeExecutar` delega à função `permiteAcao` do domínio (um teste de integração com espiamento de chamada — Requirement 13.8).

**Cobertura mínima**: todo módulo tem ao menos 1 teste por função exportada (Requirement 14.4), e `src/domain/exemplo.test.js` é removido no mesmo commit em que o primeiro teste real do domínio passa (Requirement 14.7).
