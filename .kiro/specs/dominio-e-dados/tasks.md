# Implementation Plan: Domínio e Dados

## Overview

Este plano implementa a spec `dominio-e-dados` em JavaScript (ES Modules, sem dependência nova), seguindo os PRs 4 a 7 da seção 7 de `docs/plano-do-projeto.md`. Cada bloco de nível superior corresponde a um PR/branch e termina com lint e testes, abertura do PR (sem merge), lembrete do próximo passo do fluxo e um checkpoint. Os blocos são sequenciais: cada branch parte da `main` atualizada depois do merge do PR anterior, feito pela autora.

Convenções (de `.kiro/steering/structure.md` e `tech.md`):

- Código, comentários, mensagens e nomes de variáveis em português.
- Um commit por mudança lógica, em Conventional Commits, usando as mensagens sugeridas do plano. Antes de cada commit: `npm run lint && npm test`.
- Nunca commitar na `main` e nunca fazer merge de PR.
- Os testes de propriedades do design são testes parametrizados do Vitest (`it.each` ou laço dentro de um `it`), sem `fast-check` nem outra dependência. Cada teste traz acima o comentário `// Feature: dominio-e-dados, Property N: <enunciado resumido>`.

## Tasks

- [ ] 1. PR 4: modelo e validações do chamado (branch `feat/dominio-chamado`)
  - [x] 1.1 Criar a branch `feat/dominio-chamado` a partir da `main` atualizada
    - Executar `git switch main`, `git pull` e `git switch -c feat/dominio-chamado`
    - Confirmar que a issue correspondente está em "Doing" no quadro (lembrete para a autora)
    - _Requirements: 14.5, 14.6_

  - [x] 1.2 Criar `src/domain/constantes.js` e o primeiro teste real do domínio
    - Exportar `Perfil`, `Status`, `ORDEM_STATUS`, `CATEGORIAS` (5 valores), `PRIORIDADES` (4 valores) e `Acao`, conforme o design
    - Criar `src/domain/constantes.test.js` verificando valores e ordem de `CATEGORIAS`, `PRIORIDADES` e `ORDEM_STATUS`, e que `Perfil`, `Status` e `Acao` têm os valores esperados
    - Este teste é obrigatório (não opcional): é o primeiro teste real que habilita a remoção de `exemplo.test.js` na tarefa 1.5
    - _Requirements: 4.1, 4.2, 5.1, 9.9, 14.4, 14.5, 14.6_

  - [x] 1.3 Criar `src/domain/modelo-chamado.js` com os tipos JSDoc e `criarChamado`
    - Declarar com JSDoc `Comentario`, `Chamado`, `DadosNovoChamado`, `Erro` e `ResultadoCriacao`
    - Implementar `criarChamado(dados, dataAtual)` como função pura: valida `dataAtual` (instância de `Date` com `getTime()` válido) e, se inválida, devolve `{ sucesso: false, erros: [{ campo: 'dataAtual', mensagem }] }` em português
    - Montar o Chamado com `id: null`, `status: Status.ABERTO`, `responsavel: null`, `comentarios: []`, `dataCriacao` e `dataAtualizacao` iguais a `dataAtual`, título sem espaços nas pontas e solicitante vindo dos dados informados
    - Nesta etapa a validação dos campos ainda não existe: ela é ligada à função na tarefa 1.6, que cobre a recusa por campo inválido (Requirement 1.7)
    - Não mutar `dados` nem `dataAtual` e não ler o relógio do sistema
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.8, 1.9, 1.10, 14.1, 14.2_

  - [x]* 1.4 Escrever testes unitários de `criarChamado` em `src/domain/modelo-chamado.test.js`
    - Caso concreto e legível de criação bem-sucedida, que serve de documentação
    - `dataAtual` ausente ou inválida recusa a criação com mensagem em português
    - Título com espaços nas pontas é gravado sem eles
    - _Requirements: 1.1, 1.6, 1.8, 14.4_

  - [x] 1.5 Remover `src/domain/exemplo.test.js` e fazer o commit "feat: define modelo e criação de chamado"
    - Rodar `npm test` e confirmar que o teste de `constantes.test.js` passa antes de apagar o arquivo de exemplo
    - Remover `src/domain/exemplo.test.js` e rodar `npm run lint && npm test` de novo
    - Adicionar ao commit apenas `constantes.js`, `constantes.test.js`, `modelo-chamado.js`, `modelo-chamado.test.js` (se existir) e a remoção do exemplo
    - Mensagem: `feat: define modelo e criação de chamado`
    - _Requirements: 14.7, 14.4_

  - [x] 1.6 Criar `src/domain/validacao-chamado.js`, ligar a validação a `criarChamado` e fazer o commit "feat: valida título e descrição"
    - Implementar `validarTitulo` (obrigatório, tipo texto, mínimo de 5 caracteres após `trim`), `validarDescricao` (obrigatória, tipo texto, `trim` removendo espaços, tabs e quebras de linha), `validarCategoria`, `validarPrioridade` e `validarSolicitante`, cada um devolvendo `null` ou `{ campo, mensagem }` em português, sem lançar exceção nem mutar a entrada
    - Implementar `validarChamado(dados)` concatenando os erros dos cinco validadores, sem parar no primeiro (exatamente um erro por campo inválido)
    - Ligar `validarChamado` em `criarChamado`: com erros, devolver `{ sucesso: false, erros }` sem Chamado
    - Observação: o commit leva o nome do plano, mas inclui também os validadores de categoria, prioridade e solicitante, porque `validarChamado` precisa dos cinco campos para recusar a criação
    - Rodar `npm run lint && npm test` e fazer o commit com a mensagem `feat: valida título e descrição`
    - _Requirements: 1.7, 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 14.1_

  - [x]* 1.7 Escrever testes unitários em `src/domain/validacao-chamado.test.js`
    - Um teste para cada função exportada (`validarChamado` e os cinco validadores)
    - Bordas exatas: título com 4 e com 5 caracteres após `trim`; descrição só com tabs e quebras de linha; categoria e prioridade com caixa ou acento diferente; solicitante só com espaços
    - Vários campos inválidos ao mesmo tempo devolvem um erro por campo
    - _Requirements: 2.1, 2.2, 3.2, 4.5, 4.6, 4.7, 4.9, 14.4_

  - [x]* 1.8 Escrever teste parametrizado da Property 3 (título)
    - **Property 3: Título válido nunca gera erro; título inválido sempre gera exatamente um erro de título**
    - Gerar ao menos 100 casos (textos de tamanhos variados, com espaços nas pontas, vazios, `undefined`, `null`, números, booleanos, objetos e listas)
    - **Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5**

  - [x]* 1.9 Escrever teste parametrizado da Property 4 (descrição)
    - **Property 4: Descrição válida nunca gera erro; descrição inválida sempre gera exatamente um erro de descrição**
    - Gerar ao menos 100 casos, incluindo textos só com espaços, tabs e quebras de linha e tipos diferentes de texto
    - **Validates: Requirements 3.1, 3.2, 3.3**

  - [x]* 1.10 Escrever teste parametrizado da Property 5 (categoria, prioridade e solicitante)
    - **Property 5: Categoria, prioridade e solicitante só são aceitos quando pertencem exatamente ao conjunto válido**
    - Cobrir exaustivamente os valores das listas fixas e gerar variações inválidas (caixa, acento, ausentes, outros tipos)
    - **Validates: Requirements 4.3, 4.4, 4.5, 4.6, 4.7, 4.8**

  - [x]* 1.11 Escrever teste parametrizado da Property 1 (criação válida)
    - **Property 1: Criação de chamado válido produz um Chamado completo e consistente**
    - Gerar ao menos 100 combinações de dados válidos e datas válidas em `src/domain/modelo-chamado.test.js`
    - **Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.9**

  - [x]* 1.12 Escrever teste parametrizado da Property 2 (dados inválidos)
    - **Property 2: Dados inválidos nunca geram um Chamado, e geram exatamente um erro por campo inválido**
    - Gerar ao menos 100 combinações de subconjuntos de campos inválidos e confirmar a contagem de erros e a ausência de `chamado`
    - **Validates: Requirements 1.7, 4.9**

  - [x]* 1.13 Escrever teste parametrizado da Property 10, parte de `criarChamado`
    - **Property 10: Toda ação do domínio devolve um novo objeto e nunca modifica os parâmetros recebidos**
    - Comparar cópia profunda de `dados` e de `dataAtual` antes e depois de `criarChamado`, em casos de sucesso e de recusa (a parte de Regras_de_Status fica no bloco 2)
    - **Validates: Requirements 1.10**

  - [ ]* 1.14 Fazer o commit "test: cobre validações de chamado"
    - Rodar `npm run lint && npm test`
    - Adicionar ao commit os testes das tarefas 1.7 a 1.13 e, se a tarefa 1.4 foi escrita depois do commit anterior, os ajustes dela
    - Mensagem: `test: cobre validações de chamado`
    - _Requirements: 14.4_

  - [ ] 1.15 Rodar `npm run lint && npm test` no estado final do bloco
    - Corrigir qualquer problema de lint ou teste com commit pequeno e convencional (`fix:` ou `test:`), sem misturar mudanças lógicas
    - Rodar `git push -u origin feat/dominio-chamado`
    - _Requirements: 14.4, 14.5, 14.6_

  - [ ] 1.16 Abrir o PR da branch `feat/dominio-chamado` (sem fazer merge)
    - Usar `gh pr create` com título e descrição em português e `Closes #N` da issue correspondente
    - Não fazer merge. Parar e avisar a autora de que o PR está aberto
    - _Requirements: 14.5_

  - [ ] 1.17 Lembrar a autora do próximo passo do fluxo
    - Informar: esperar o CI ficar verde, mergear o PR 4 (ação dela), atualizar a `main` local e anotar em `docs/uso-de-ia.md` o que foi mudado ou recusado, incluindo a decisão de usar testes parametrizados do Vitest em vez de uma biblioteca de propriedades
    - Informar que o próximo bloco é o PR 5, branch `feat/regras-status`, e a issue correspondente deve ir para "Doing"
    - _Requirements: 14.5_

  - [ ] 1.18 Checkpoint: bloco do PR 4 concluído
    - Ensure all tests pass, ask the user if questions arise.

- [ ] 2. PR 5: regras de status e permissões (branch `feat/regras-status`)
  - [ ] 2.1 Criar a branch `feat/regras-status` a partir da `main` atualizada
    - Confirmar que o PR 4 foi mergeado pela autora; então `git switch main`, `git pull` e `git switch -c feat/regras-status`
    - _Requirements: 14.5, 14.6_

  - [ ] 2.2 Implementar `mudarStatus` em `src/domain/regras-status.js`
    - Declarar com JSDoc `ResultadoTransicao` e `Usuario`
    - Função pura `mudarStatus(chamado, statusDestino, perfil, dataAtual)`: lançar `Error` em português se `dataAtual` for ausente ou inválida; recusar `Fechado` com motivo que cita o estado Fechado; aceitar somente o próximo status de `ORDEM_STATUS`; ao ir de Em andamento para Resolvido, exigir ao menos 1 comentário, tratando lista ausente, nula ou não lista como vazia
    - Em sucesso, devolver novo objeto com o status novo e `dataAtualizacao` igual a `dataAtual`, mantendo os demais campos; em recusa, devolver `{ sucesso: false, motivo }` sem tocar no Chamado
    - Usar somente as constantes de `constantes.js` nas comparações
    - A checagem de permissão ainda não existe aqui: ela entra na tarefa 2.5
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 7.1, 9.9, 10.1, 10.2, 10.3, 10.4, 14.1, 14.2, 14.3_

  - [ ] 2.3 Implementar `assumirChamado` e fazer o commit "feat: implementa transições de status"
    - Função pura `assumirChamado(chamado, usuario, dataAtual)`: lançar `Error` em português para `dataAtual` inválida; recusar `usuario` ausente, que não é objeto ou com nome ausente, que não é texto ou vazio após `trim`; recusar Chamado que não esteja Aberto (Em andamento, Resolvido e Fechado), com motivo em português
    - Em sucesso, devolver novo objeto com `status: Status.EM_ANDAMENTO`, `responsavel` igual ao nome do usuário, `dataAtualizacao` igual a `dataAtual` e demais campos intactos
    - Rodar `npm run lint && npm test` e fazer o commit `feat: implementa transições de status`
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 7.1, 14.1, 14.3_

  - [ ] 2.4 Criar `src/domain/permissoes.js` com `permiteAcao`
    - `permiteAcao(perfil, acao)` devolve `true` somente quando `perfil === Perfil.ATENDENTE` e `acao` é uma das três ações de `Acao`; para perfil ou ação ausentes, inválidos ou de caixa diferente, devolve `false` sem lançar erro
    - _Requirements: 9.4, 9.6, 9.7, 9.9_

  - [ ] 2.5 Aplicar a permissão em `mudarStatus` e `assumirChamado` e fazer o commit "feat: restringe mudanças ao atendente"
    - `mudarStatus` passa a receber e checar o perfil (`Acao.MUDAR_STATUS`; fechar usa `Acao.FECHAR` quando o destino é Fechado) antes de qualquer outra checagem; `assumirChamado` checa `usuario.perfil` com `Acao.ASSUMIR`, obtendo o perfil somente do usuário
    - Perfil ausente, vazio ou diferente de "Solicitante" e "Atendente" (sensível à caixa) é recusado com motivo em português
    - Garantir a precedência: o motivo de permissão vem antes dos motivos de transição, de Chamado Fechado e de comentário
    - Rodar `npm run lint && npm test` e fazer o commit `feat: restringe mudanças ao atendente`
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.8, 8.8_

  - [ ] 2.6 Implementar `reabrirChamado` e fazer o commit "feat: permite reabrir chamado resolvido"
    - Função pura `reabrirChamado(chamado, perfil, dataAtual)` com a ordem: `dataAtual` válida (senão lança erro), permissão do perfil, Chamado Fechado (motivo "nunca é reaberto"), status Resolvido
    - Em sucesso, devolver novo objeto com `status: Status.EM_ANDAMENTO`, `dataAtualizacao` igual a `dataAtual` e `responsavel`, `comentarios` e `dataCriacao` preservados; não consultar comentários
    - Rodar `npm run lint && npm test` e fazer o commit `feat: permite reabrir chamado resolvido`
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 7.2, 9.5, 10.4_

  - [ ]* 2.7 Escrever testes unitários de `permiteAcao` em `src/domain/permissoes.test.js`
    - Tabela exaustiva com `it.each`: 2 perfis × 3 ações, mais entradas inválidas (perfil ausente, vazio, variação de caixa, ação desconhecida)
    - _Requirements: 9.4, 9.6, 9.7, 14.4_

  - [ ]* 2.8 Escrever teste parametrizado da Property 12 (permissões)
    - **Property 12: Somente o Atendente tem permissão para qualquer uma das três ações**
    - Cobrir todas as combinações de perfil e ação, incluindo valores inválidos
    - **Validates: Requirements 9.4, 9.6, 9.7, 9.9**

  - [ ]* 2.9 Escrever testes unitários em `src/domain/regras-status.test.js`
    - Um teste para cada função exportada (`mudarStatus`, `assumirChamado`, `reabrirChamado`)
    - `dataAtual` ausente ou inválida lança erro em português
    - Um caso concreto de cada transição válida: Aberto para Em andamento (assumir), Em andamento para Resolvido com comentário, Resolvido para Fechado e Resolvido para Em andamento (reabrir)
    - _Requirements: 5.2, 5.3, 6.1, 8.1, 14.3, 14.4_

  - [ ]* 2.10 Escrever teste parametrizado da Property 6 (resolver exige comentário)
    - **Property 6: Resolver um chamado exige ao menos um comentário, e só isso decide essa regra**
    - Incluir comentários ausentes, nulos e não lista, tratados como vazios
    - **Validates: Requirements 5.2, 5.5, 10.1, 10.2, 10.3**

  - [ ]* 2.11 Escrever teste parametrizado da Property 7 (ordem das transições)
    - **Property 7: Transição de status só é aceita quando o destino é o próximo da ordem, ou é a reabertura de um Resolvido**
    - Cobrir exaustivamente os pares dos 4 status e adicionar destinos fora de `Status`
    - **Validates: Requirements 5.1, 5.3, 5.4**

  - [ ]* 2.12 Escrever teste parametrizado da Property 8 (Fechado é definitivo)
    - **Property 8: Chamado Fechado nunca muda de status nem é reaberto, para nenhum perfil**
    - Cobrir todos os destinos e os dois perfis, para `mudarStatus` e `reabrirChamado`
    - **Validates: Requirements 7.1, 7.2**

  - [ ]* 2.13 Escrever teste parametrizado da Property 9 (reabertura)
    - **Property 9: Reabrir só é aceito para um Chamado Resolvido e por um Atendente; o resultado preserva responsável, comentários e data de criação**
    - Cobrir todos os status e perfis
    - **Validates: Requirements 6.1, 6.2, 6.3, 6.4, 6.5, 9.1**

  - [ ]* 2.14 Escrever teste parametrizado da Property 10 (imutabilidade), parte de Regras_de_Status
    - **Property 10: Toda ação do domínio devolve um novo objeto e nunca modifica os parâmetros recebidos**
    - Comparar cópia profunda de `chamado` e `usuario` antes e depois de `mudarStatus`, `reabrirChamado` e `assumirChamado`, em sucesso e em recusa, e conferir que o objeto devolvido em sucesso é diferente do recebido
    - **Validates: Requirements 5.6, 5.7, 5.8, 6.1, 8.3, 8.6, 8.7**

  - [ ]* 2.15 Escrever teste parametrizado da Property 11 (assumir)
    - **Property 11: Assumir só é aceito para um Chamado Aberto, por um Atendente com Usuario válido, e define o responsável**
    - Gerar usuários com nomes válidos e inválidos, perfis variados e todos os status
    - **Validates: Requirements 8.1, 8.2, 8.3, 8.4, 8.5, 9.1**

  - [ ]* 2.16 Escrever teste parametrizado da Property 13 (precedência da permissão)
    - **Property 13: A checagem de permissão sempre precede as checagens de transição e de comentário**
    - Usar Chamados que também violariam transição, comentário ou estado Fechado e conferir que o motivo devolvido é o de permissão
    - **Validates: Requirements 9.2, 9.3, 9.8**

  - [ ]* 2.17 Fazer o commit "test: cobre transições e permissões"
    - Rodar `npm run lint && npm test`
    - Adicionar ao commit apenas os arquivos de teste das tarefas 2.7 a 2.16
    - Mensagem: `test: cobre transições e permissões`
    - _Requirements: 14.4_

  - [ ] 2.18 Rodar `npm run lint && npm test` no estado final do bloco
    - Corrigir qualquer problema com commit pequeno e convencional, sem misturar mudanças lógicas
    - Rodar `git push -u origin feat/regras-status`
    - _Requirements: 14.4, 14.5, 14.6_

  - [ ] 2.19 Abrir o PR da branch `feat/regras-status` (sem fazer merge)
    - Usar `gh pr create` com título e descrição em português e `Closes #N`
    - Não fazer merge. Parar e avisar a autora de que o PR está aberto
    - _Requirements: 14.5_

  - [ ] 2.20 Lembrar a autora do próximo passo do fluxo
    - Informar: esperar o CI ficar verde, mergear o PR 5 (ação dela), atualizar a `main` local e anotar em `docs/uso-de-ia.md` o que foi mudado ou recusado
    - Informar que o próximo bloco é o PR 6, branch `feat/repositorio`, e a issue correspondente deve ir para "Doing"
    - _Requirements: 14.5_

  - [ ] 2.21 Checkpoint: bloco do PR 5 concluído
    - Ensure all tests pass, ask the user if questions arise.

- [ ] 3. PR 6: repositório de chamados (branch `feat/repositorio`)
  - [ ] 3.1 Criar a branch `feat/repositorio` a partir da `main` atualizada
    - Confirmar que o PR 5 foi mergeado pela autora; então `git switch main`, `git pull` e `git switch -c feat/repositorio`
    - _Requirements: 14.5, 14.6_

  - [ ] 3.2 Criar `src/services/repositorio-chamados.js` com o contrato em JSDoc e fazer o commit "feat: documenta contrato do repositório"
    - Documentar os tipos `Chamado` e `Comentario` (por `import(...)` do domínio ou `@typedef`) e o tipo `RepositorioChamados` com exatamente 4 operações: `listarTodos`, `buscarPorId`, `salvar` e `atualizar`
    - Para cada operação, documentar nome, tipos dos parâmetros, tipo do retorno e erros lançados: `buscarPorId` devolve `null` se não existir; `listarTodos` devolve lista vazia sem Chamados; `atualizar` lança "Chamado não encontrado" para id inexistente; todas lançam erro de falha de armazenamento
    - O arquivo contém apenas documentação e nenhuma lógica de acesso ao localStorage
    - Rodar `npm run lint && npm test` e fazer o commit `feat: documenta contrato do repositório`
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7, 11.8, 14.5, 14.6_

  - [ ] 3.3 Criar `src/services/repositorio-chamados-local-storage.js` e fazer o commit "feat: implementa repositório em localStorage"
    - `criarRepositorioChamadosLocalStorage(armazenamento)` recebe o armazenamento por parâmetro e usa `globalThis.localStorage` somente quando nenhum for informado
    - Guardar a coleção completa em JSON sob uma única chave (por exemplo `'painel-de-chamados:chamados'`), serializando datas com `toISOString()` e revivendo `dataCriacao`, `dataAtualizacao` e `comentarios[].data` como `Date`
    - `listarTodos`: chave ausente devolve `[]` sem criar a chave; JSON inválido lança erro em português de dados corrompidos sem alterar o conteúdo gravado
    - `buscarPorId`: devolve o Chamado ou `null`
    - `salvar`: atribui id com `crypto.randomUUID()`, grava e devolve o Chamado com o id; ids diferentes mesmo entre instâncias sobre o mesmo armazenamento
    - `atualizar`: id inexistente lança "Chamado não encontrado" em português sem alterar a coleção
    - Falha em `setItem` lança erro em português de falha ao gravar, com a gravação como última etapa, preservando o conteúdo anterior
    - Rodar `npm run lint && npm test` e fazer o commit `feat: implementa repositório em localStorage`
    - _Requirements: 11.5, 11.6, 11.7, 11.8, 12.1, 12.2, 12.3, 12.5, 12.6, 12.7, 12.8, 12.9, 12.10, 14.5, 14.6_

  - [ ]* 3.4 Escrever testes unitários em `src/services/repositorio-chamados-local-storage.test.js`
    - Criar no próprio arquivo um armazenamento em memória com `getItem`, `setItem` e `removeItem`, sem dependência de mock
    - Chave ausente devolve lista vazia e não cria a chave; conteúdo não JSON lança erro de corrupção e o conteúdo fica byte a byte igual; atualizar id inexistente lança erro e preserva a coleção; `setItem` que lança preserva o conteúdo anterior; `buscarPorId` devolve `null` para id inexistente
    - Um teste para cada função exportada
    - _Requirements: 11.3, 11.7, 11.8, 12.1, 12.5, 12.6, 12.7, 12.9, 12.10, 14.4_

  - [ ]* 3.5 Escrever teste parametrizado da Property 14 (ids únicos)
    - **Property 14: Salvar um Chamado sempre atribui um id diferente de todos os já armazenados**
    - Salvar N ≥ 2 chamados (várias repetições), inclusive com uma nova instância do repositório por salvamento sobre o mesmo armazenamento, e conferir que os ids são dois a dois diferentes
    - **Validates: Requirements 11.5, 12.8**

  - [ ]* 3.6 Escrever teste parametrizado da Property 15 (ida e volta)
    - **Property 15: Salvar e depois ler reproduz o Chamado original (propriedade de ida e volta)**
    - Gerar ao menos 100 Chamados válidos, com 0 ou mais comentários, e comparar profundamente o Chamado salvo e o lido, incluindo `Date` com o mesmo valor em milissegundos e a ordem dos comentários
    - **Validates: Requirements 12.2, 12.3, 12.4**

  - [ ]* 3.7 Fazer o commit "test: cobre repositório"
    - Rodar `npm run lint && npm test`
    - Adicionar ao commit apenas os testes das tarefas 3.4 a 3.6
    - Mensagem: `test: cobre repositório`
    - _Requirements: 14.4_

  - [ ] 3.8 Rodar `npm run lint && npm test` no estado final do bloco
    - Corrigir qualquer problema com commit pequeno e convencional, sem misturar mudanças lógicas
    - Rodar `git push -u origin feat/repositorio`
    - _Requirements: 14.4, 14.5, 14.6_

  - [ ] 3.9 Abrir o PR da branch `feat/repositorio` (sem fazer merge)
    - Usar `gh pr create` com título e descrição em português e `Closes #N`
    - Não fazer merge. Parar e avisar a autora de que o PR está aberto
    - _Requirements: 14.5_

  - [ ] 3.10 Lembrar a autora do próximo passo do fluxo
    - Informar: esperar o CI ficar verde, mergear o PR 6 (ação dela), atualizar a `main` local e anotar em `docs/uso-de-ia.md` o que foi mudado ou recusado
    - Informar que o próximo bloco é o PR 7, branch `feat/sessao-perfil`, e a issue correspondente deve ir para "Doing"
    - _Requirements: 14.5_

  - [ ] 3.11 Checkpoint: bloco do PR 6 concluído
    - Ensure all tests pass, ask the user if questions arise.

- [ ] 4. PR 7: sessão e perfil (branch `feat/sessao-perfil`)
  - Observação de escopo: nesta spec o bloco cobre somente a lógica de sessão e a lista de usuários de demonstração em `src/session`, sem interface de tela. O seletor visual e a exibição de ações na UI (inclusive a mensagem do Requirement 13.11 e o destaque do Requirement 13.10) pertencem à spec de interface. Por isso os dois commits do plano são mapeados assim: `feat: adiciona seletor de perfil` entrega a lista de usuários e a lógica de escolha, persistência e notificação do usuário atual (os dados que o seletor da UI consome); `feat: exibe ações conforme o perfil` entrega o perfil atual e a consulta de ações permitidas (os dados que a UI consome para mostrar ou esconder ações).

  - [ ] 4.1 Criar a branch `feat/sessao-perfil` a partir da `main` atualizada
    - Confirmar que o PR 6 foi mergeado pela autora; então `git switch main`, `git pull` e `git switch -c feat/sessao-perfil`
    - _Requirements: 14.5, 14.6_

  - [ ] 4.2 Criar `src/session/usuarios-demo.js` com `LISTA_DE_USUARIOS`
    - Lista fixa e congelada (`Object.freeze` na lista e em cada usuário): Ana (Solicitante), Carlos (Atendente), Beatriz (Solicitante) e Diego (Atendente), usando as constantes de `Perfil` do domínio
    - Nomes não vazios e únicos; a interface não consegue alterar a lista
    - _Requirements: 15.1, 15.2, 15.3, 15.4, 13.1_

  - [ ] 4.3 Criar `src/session/sessao.js` com `criarSessao` (escolha, persistência e notificação do usuário atual)
    - `criarSessao(armazenamento)` usa `globalThis.localStorage` somente quando nenhum for informado
    - Chave própria (por exemplo `'painel-de-chamados:usuario-atual'`) guardando só o nome do usuário atual, como texto puro
    - Na criação, ler o valor guardado; se ausente, vazio, diferente de qualquer nome da lista (sensível à caixa) ou se a leitura lançar erro, usar o primeiro Solicitante de `LISTA_DE_USUARIOS`
    - `obterUsuarioAtual()` e `selecionarUsuario(nome)`: localizar o usuário na lista, atualizar o estado em memória, gravar (ignorando falha de escrita e mantendo o valor em memória) e notificar cada ouvinte exatamente uma vez somente quando o usuário muda
    - `aoMudarUsuario(ouvinte)` devolve a função que cancela o registro
    - Não guardar dados de Chamados nem o perfil separadamente; todo acesso ao armazenamento fica em `src/session`; sem campo de nome livre, e o nome do solicitante e o usuário para assumir vêm de `obterUsuarioAtual()`
    - _Requirements: 13.2, 13.4, 13.5, 13.6, 13.7, 13.9, 13.12, 13.13_

  - [ ]* 4.4 Escrever testes unitários em `src/session/usuarios-demo.test.js`
    - Ao menos 2 Solicitantes e 2 Atendentes; inclui "Ana" Solicitante e "Carlos" Atendente; nomes únicos e não vazios; perfis iguais a valores de `Perfil`; lista e usuários congelados (`Object.isFrozen`)
    - _Requirements: 15.1, 15.2, 15.3, 14.4_

  - [ ]* 4.5 Escrever testes unitários de `criarSessao` em `src/session/sessao.test.js`
    - Armazenamento em memória definido no próprio arquivo de teste
    - Usuário inicial é o primeiro Solicitante quando não há valor guardado; falha simulada de leitura não interrompe a criação; falha simulada de escrita mantém o usuário em memória; `obterUsuarioAtual().nome` serve como solicitante e o objeto serve para assumir
    - Um teste para cada função exportada
    - _Requirements: 13.2, 13.5, 13.9, 13.12, 13.13, 14.4_

  - [ ]* 4.6 Escrever teste parametrizado da Property 16 (persistência da escolha)
    - **Property 16: Selecionar um usuário da lista persiste e sobrevive a uma nova instância da sessão sobre o mesmo armazenamento**
    - Cobrir todos os usuários de `LISTA_DE_USUARIOS`
    - **Validates: Requirements 13.3, 13.4**

  - [ ]* 4.7 Escrever teste parametrizado da Property 17 (valor guardado inválido)
    - **Property 17: Valor de armazenamento inválido ou ausente sempre cai para o primeiro Solicitante da lista**
    - Gerar ao menos 100 textos que não são nome exato de usuário, incluindo vazio e variações de caixa
    - **Validates: Requirements 13.5, 13.6**

  - [ ]* 4.8 Escrever teste parametrizado da Property 18 (notificação)
    - **Property 18: Mudar de usuário notifica cada ouvinte registrado exatamente uma vez**
    - Variar a quantidade de ouvintes (0 ou mais) e cancelar alguns antes da mudança
    - **Validates: Requirements 13.7**

  - [ ] 4.9 Rodar `npm run lint && npm test` e fazer o commit "feat: adiciona seletor de perfil"
    - Adicionar ao commit `usuarios-demo.js`, `sessao.js` e os testes das tarefas 4.4 a 4.8 que tiverem sido escritos
    - Mensagem: `feat: adiciona seletor de perfil`
    - _Requirements: 13.2, 13.4, 13.5, 13.6, 13.7, 15.1_

  - [ ] 4.10 Adicionar `obterPerfilAtual` e `podeExecutar` a `src/session/sessao.js`
    - `obterPerfilAtual()` devolve `obterUsuarioAtual().perfil`, sem guardar o perfil separadamente
    - `podeExecutar(acao)` devolve `permiteAcao(obterPerfilAtual(), acao)`, importada de `src/domain/permissoes.js`, sem nenhuma regra de permissão própria
    - A mensagem para o perfil Solicitante (Requirement 13.11) é texto de interface e fica para a spec de interface; a sessão só informa, por `podeExecutar`, que as ações não estão disponíveis
    - _Requirements: 13.3, 13.8_

  - [ ]* 4.11 Escrever testes de `obterPerfilAtual` e `podeExecutar` em `src/session/sessao.test.js`
    - `obterPerfilAtual` devolve o perfil do usuário escolhido, para todos os usuários da lista
    - `podeExecutar` delega a `permiteAcao` (espiar a chamada com `vi.spyOn` ou `vi.mock` do Vitest) e devolve `false` para Solicitante e `true` para Atendente nas 3 ações
    - _Requirements: 13.3, 13.8, 14.4_

  - [ ] 4.12 Rodar `npm run lint && npm test` e fazer o commit "feat: exibe ações conforme o perfil"
    - Adicionar ao commit as mudanças de `sessao.js` e os testes da tarefa 4.11, se escritos
    - Mensagem: `feat: exibe ações conforme o perfil`
    - _Requirements: 13.3, 13.8_

  - [ ] 4.13 Rodar `npm run lint && npm test` no estado final do bloco
    - Corrigir qualquer problema com commit pequeno e convencional, sem misturar mudanças lógicas
    - Rodar `git push -u origin feat/sessao-perfil`
    - _Requirements: 14.4, 14.5, 14.6_

  - [ ] 4.14 Abrir o PR da branch `feat/sessao-perfil` (sem fazer merge)
    - Usar `gh pr create` com título e descrição em português e `Closes #N`; registrar na descrição a observação de escopo (sem interface de tela nesta spec)
    - Não fazer merge. Parar e avisar a autora de que o PR está aberto
    - _Requirements: 14.5_

  - [ ] 4.15 Lembrar a autora do próximo passo do fluxo
    - Informar: esperar o CI ficar verde, mergear o PR 7 (ação dela), atualizar a `main` local e anotar em `docs/uso-de-ia.md` o que foi mudado ou recusado
    - Informar que a spec `dominio-e-dados` termina aqui e o próximo passo é a spec de interface (PRs 8 a 11), que usa `src/session` para o seletor e a exibição de ações
    - _Requirements: 14.5_

  - [ ] 4.16 Checkpoint: bloco do PR 7 concluído
    - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tarefas marcadas com `*` são opcionais (testes) e podem ser puladas para um MVP mais rápido. O teste de `constantes.test.js` (tarefa 1.2) é obrigatório, pois habilita a remoção de `exemplo.test.js` (Requirement 14.7).
- Se as tarefas de teste opcionais forem puladas, os commits `test:` correspondentes não existem; o Requirement 14.4 (um teste por função exportada) só é atendido com elas.
- Cada commit sugerido do plano corresponde a uma mudança lógica. Exceção declarada: o commit `feat: valida título e descrição` inclui também os validadores de categoria, prioridade e solicitante (tarefa 1.6).
- As tarefas de abrir PR e de lembrar o próximo passo são ações de fluxo de Git pedidas pelo plano; o agente nunca faz merge.
- Os blocos dependem do merge do PR anterior, feito pela autora, então o grafo de dependências é sequencial entre eles.
- A anotação em `docs/uso-de-ia.md` sobre testes parametrizados no lugar de uma biblioteca de propriedades é feita pela autora (plano, seção 6, passo 3).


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
    { "id": 17, "tasks": ["2.1"] },
    { "id": 18, "tasks": ["2.2"] },
    { "id": 19, "tasks": ["2.3"] },
    { "id": 20, "tasks": ["2.4"] },
    { "id": 21, "tasks": ["2.5"] },
    { "id": 22, "tasks": ["2.6"] },
    { "id": 23, "tasks": ["2.7"] },
    { "id": 24, "tasks": ["2.8"] },
    { "id": 25, "tasks": ["2.9"] },
    { "id": 26, "tasks": ["2.10"] },
    { "id": 27, "tasks": ["2.11"] },
    { "id": 28, "tasks": ["2.12"] },
    { "id": 29, "tasks": ["2.13"] },
    { "id": 30, "tasks": ["2.14"] },
    { "id": 31, "tasks": ["2.15"] },
    { "id": 32, "tasks": ["2.16"] },
    { "id": 33, "tasks": ["2.17"] },
    { "id": 34, "tasks": ["2.18"] },
    { "id": 35, "tasks": ["2.19"] },
    { "id": 36, "tasks": ["2.20"] },
    { "id": 37, "tasks": ["3.1"] },
    { "id": 38, "tasks": ["3.2"] },
    { "id": 39, "tasks": ["3.3"] },
    { "id": 40, "tasks": ["3.4"] },
    { "id": 41, "tasks": ["3.5"] },
    { "id": 42, "tasks": ["3.6"] },
    { "id": 43, "tasks": ["3.7"] },
    { "id": 44, "tasks": ["3.8"] },
    { "id": 45, "tasks": ["3.9"] },
    { "id": 46, "tasks": ["3.10"] },
    { "id": 47, "tasks": ["4.1"] },
    { "id": 48, "tasks": ["4.2"] },
    { "id": 49, "tasks": ["4.3"] },
    { "id": 50, "tasks": ["4.4"] },
    { "id": 51, "tasks": ["4.5"] },
    { "id": 52, "tasks": ["4.6"] },
    { "id": 53, "tasks": ["4.7"] },
    { "id": 54, "tasks": ["4.8"] },
    { "id": 55, "tasks": ["4.9"] },
    { "id": 56, "tasks": ["4.10"] },
    { "id": 57, "tasks": ["4.11"] },
    { "id": 58, "tasks": ["4.12"] },
    { "id": 59, "tasks": ["4.13"] },
    { "id": 60, "tasks": ["4.14"] },
    { "id": 61, "tasks": ["4.15"] }
  ]
}
```
