# Requirements Document

## Introduction

Esta spec cobre a interface do Painel de Chamados, um mini help desk interno. Ela é a Spec B do plano do projeto (`docs/plano-do-projeto.md`) e corresponde aos PRs 8 a 11 da seção 7. As regras de negócio da seção 2 do plano são decisões já tomadas e não são alteradas nem reinterpretadas aqui. A interface apenas as consome por meio das funções que a spec `dominio-e-dados` já entregou.

O escopo, por PR, é:

- PR 8 (`feat/lista-chamados`): card do chamado, badges de status e de prioridade, renderização da lista, seletor de usuário e roteamento por hash, ligados em `src/main.js`.
- PR 9 (`feat/novo-chamado`): formulário de novo chamado e exibição dos erros de validação, um por campo.
- PR 10 (`feat/filtros-ordenacao`): filtros por status, categoria e prioridade, busca por texto, ordenação, e a implementação da filtragem e da ordenação como funções puras em `src/domain`.
- PR 11 (`feat/detalhe-chamado`): página de detalhe e ações Assumir, Avançar status, Reabrir e Fechar.

A interface reutiliza as funções existentes: `criarChamado`, `mudarStatus`, `assumirChamado`, `reabrirChamado`, `permiteAcao`, `criarRepositorioChamadosLocalStorage`, `criarSessao` e `LISTA_DE_USUARIOS`. Ela não reescreve nenhuma regra de domínio.

Ficam fora do escopo, por pertencerem à Spec C: adicionar e listar comentários na interface, o resumo (dashboard) e o alerta de chamado parado. Como a regra 8 do plano exige ao menos um comentário para resolver, e esta spec não oferece como comentar, a tentativa de resolver um chamado Em andamento sem comentários é recusada pelo Dominio com o motivo exibido na tela. Esse comportamento é esperado até a Spec C.

Decisões de interface tomadas nesta spec, que não alteram regras de negócio:

- Qualquer Usuario_Atual pode abrir um Chamado, pois o Dominio não restringe a criação por Perfil.
- Os chamados são ordenados e filtrados em memória, após a leitura do Repositorio.
- A ordenação por prioridade sempre prevalece sobre a ordenação por data, conforme a regra 6 do plano.
- Os filtros, a busca e a ordenação ficam somente em memória da página de lista e voltam ao valor inicial quando a página de lista é aberta de novo.

## Glossary

- **Sistema**: Aplicação web Painel de Chamados, formada pela Interface, pelo Dominio, pelo Repositorio e pela Sessao.
- **Interface**: Conjunto de `src/components`, `src/pages` e `src/main.js`, que cria elementos DOM e consome Dominio, Repositorio e Sessao.
- **Dominio**: Módulo `src/domain`, de funções puras sem DOM e sem localStorage.
- **Repositorio**: Objeto criado por `criarRepositorioChamadosLocalStorage`, com as operações `listarTodos`, `buscarPorId`, `salvar` e `atualizar`.
- **Sessao**: Objeto criado por `criarSessao`, que informa o Usuario_Atual, o Perfil atual e `podeExecutar(acao)`, e notifica mudanças do Usuario_Atual por `aoMudarUsuario`.
- **Usuario_Atual**: Usuario da `LISTA_DE_USUARIOS` escolhido no Seletor_de_Usuario.
- **Perfil**: Papel do Usuario_Atual: Solicitante ou Atendente.
- **Chamado**: Registro de solicitação definido pelo Dominio, com id, título, descrição, categoria, prioridade, status, solicitante, responsável, datas de criação e atualização e lista de comentários.
- **Status**: Aberto, Em andamento, Resolvido ou Fechado.
- **Categoria**: Hardware, Software, Rede, Acesso ou Outros.
- **Prioridade**: Baixa, Média, Alta ou Crítica.
- **Componente**: Função da Interface que recebe dados e devolve um elemento DOM, por exemplo `criarCardChamado(chamado)`.
- **Pagina**: Função de `src/pages` que compõe Componentes e devolve o elemento DOM de uma rota.
- **Roteador**: Parte da Interface que lê o hash da URL e exibe a Pagina correspondente.
- **Rota_Lista**: Hash `#/` (ou hash vazio), que exibe a Pagina_Lista.
- **Rota_Novo**: Hash `#/novo`, que exibe a Pagina_Novo.
- **Rota_Detalhe**: Hash `#/chamado/<id>`, em que `<id>` é o identificador do Chamado em texto (UUID), que exibe a Pagina_Detalhe.
- **Pagina_Lista**: Pagina com a Barra_de_Controles e a lista de Cards.
- **Pagina_Novo**: Pagina com o Formulario_Novo_Chamado.
- **Pagina_Detalhe**: Pagina com todas as informações de um Chamado e as Acoes_de_Status.
- **Seletor_de_Usuario**: Componente de seleção do Usuario_Atual entre os Usuarios da `LISTA_DE_USUARIOS`.
- **Card**: Componente que resume um Chamado na lista.
- **Badge_de_Status**: Componente que exibe o Status de um Chamado.
- **Badge_de_Prioridade**: Componente que exibe a Prioridade de um Chamado.
- **Formulario_Novo_Chamado**: Componente com os campos título, descrição, categoria e prioridade e o botão de envio.
- **Barra_de_Controles**: Componente da Pagina_Lista com os filtros por Status, Categoria e Prioridade, o campo de busca e o seletor de ordenação.
- **Filtros**: Conjunto formado pelo Status, pela Categoria e pela Prioridade selecionados, em que cada um pode estar sem seleção (opção "Todos").
- **Termo_de_Busca**: Texto digitado no campo de busca.
- **Ordenacao**: Opção de ordem por data, com os valores "mais antigo primeiro" (padrão) e "mais recente primeiro".
- **Filtrar_Chamados**: Função pura de `src/domain` que recebe uma lista de Chamados, os Filtros e o Termo_de_Busca e devolve a lista filtrada.
- **Ordenar_Chamados**: Função pura de `src/domain` que recebe uma lista de Chamados e uma Ordenacao e devolve uma nova lista ordenada.
- **Acoes_de_Status**: Botões da Pagina_Detalhe: Assumir, Avançar status, Reabrir e Fechar.
- **Data_Atual**: Data e hora lidas pela Interface (`new Date()`) no instante da ação do usuário e passadas como parâmetro às funções do Dominio.
- **Mensagem_de_Motivo**: Texto em português, exibido na tela, com o motivo devolvido pelo Dominio ao recusar uma ação.

## Requirements

### Requirement 1: Roteamento por hash

**User Story:** Como usuária, quero navegar entre lista, novo chamado e detalhe por endereços com hash, para que eu possa recarregar a página e compartilhar o link de um chamado.

#### Acceptance Criteria

1. WHEN o hash da URL é `#/`, `#` ou está vazio, THE Roteador SHALL exibir a Pagina_Lista no elemento `#app`.
2. WHEN o hash da URL é `#/novo`, THE Roteador SHALL exibir a Pagina_Novo no elemento `#app`.
3. WHEN o hash da URL tem o formato `#/chamado/<id>`, com `<id>` de 1 a 128 caracteres e sem o caractere `/`, THE Roteador SHALL exibir a Pagina_Detalhe do Chamado com esse id no elemento `#app`.
4. WHEN o hash da URL muda, THE Roteador SHALL remover o conteúdo anterior do elemento `#app` e exibir somente a Pagina da nova rota, de modo que o elemento `#app` contenha exatamente uma Pagina.
5. IF o hash da URL não corresponde à Rota_Lista, à Rota_Novo nem à Rota_Detalhe, incluindo `#/chamado/` sem id, `#/chamado/<id>/<texto>` e `#/novo/<texto>`, THEN THE Roteador SHALL exibir no elemento `#app` uma mensagem em português informando que a página não foi encontrada e um link para a Rota_Lista, sem exibir nenhuma outra Pagina.
6. WHEN a página é carregada com um hash válido já presente na URL, THE Roteador SHALL exibir a Pagina dessa rota sem exigir navegação prévia.
7. THE Interface SHALL exibir em todas as Paginas, inclusive na página de rota não encontrada, um link navegável para a Rota_Lista e um link navegável para a Rota_Novo.

### Requirement 2: Seletor de usuário e informação de perfil

**User Story:** Como usuária, quero escolher o usuário de demonstração em um seletor visível em todas as telas, para que eu veja o painel como Solicitante ou como Atendente sem fazer login.

#### Acceptance Criteria

1. THE Seletor_de_Usuario SHALL exibir exatamente uma opção para cada Usuario da `LISTA_DE_USUARIOS`, na ordem da lista, com o nome e o Perfil de cada Usuario no texto da opção.
2. THE Seletor_de_Usuario SHALL exibir o Usuario_Atual da Sessao como a única opção selecionada.
3. WHEN o usuário escolhe uma opção no Seletor_de_Usuario, THE Seletor_de_Usuario SHALL chamar `selecionarUsuario` da Sessao exatamente uma vez com o nome do Usuario escolhido.
4. WHEN o Usuario_Atual muda, THE Interface SHALL atualizar a Pagina exibida sem recarregar o navegador, de modo que todo conteúdo dependente do Perfil reflita o novo Usuario_Atual e o Seletor_de_Usuario exiba o novo Usuario_Atual como única opção selecionada.
5. THE Interface SHALL exibir o Seletor_de_Usuario em todas as Paginas, associado a um rótulo de texto visível.
6. WHILE o Perfil atual é Solicitante, THE Interface SHALL exibir, em todas as Paginas, uma mensagem em português informando que as ações de assumir, mudar status e fechar não estão disponíveis para esse Perfil.
7. WHEN o Perfil atual muda de Solicitante para Atendente, THE Interface SHALL remover a mensagem de indisponibilidade das ações.
8. THE Interface SHALL oferecer o Seletor_de_Usuario sem campo de nome digitado, sem login e sem senha.

### Requirement 3: Badges de status e de prioridade

**User Story:** Como usuária, quero ver status e prioridade como etiquetas legíveis, para que eu reconheça a situação de um chamado de relance.

#### Acceptance Criteria

1. WHEN um Status do Dominio é informado, THE Badge_de_Status SHALL exibir exatamente o texto do valor correspondente da constante `Status` ("Aberto", "Em andamento", "Resolvido" ou "Fechado"), sem abreviação e sem alteração de maiúsculas e minúsculas.
2. WHEN uma Prioridade do Dominio é informada, THE Badge_de_Prioridade SHALL exibir exatamente o texto do valor correspondente de `PRIORIDADES` ("Baixa", "Média", "Alta" ou "Crítica"), sem abreviação e sem alteração de maiúsculas e minúsculas.
3. WHEN um Status do Dominio é informado, THE Badge_de_Status SHALL aplicar ao badge uma classe CSS distinta das classes aplicadas aos outros 3 valores de Status.
4. WHEN uma Prioridade do Dominio é informada, THE Badge_de_Prioridade SHALL aplicar ao badge uma classe CSS distinta das classes aplicadas aos outros 3 valores de Prioridade.
5. THE Interface SHALL exibir o Status e a Prioridade como texto visível dentro do respectivo badge, de modo que o valor seja identificável sem depender da cor.
6. IF o valor informado ao Badge_de_Status ou ao Badge_de_Prioridade não pertence aos valores do Dominio (inclusive `undefined`, `null` ou texto vazio), THEN THE Componente SHALL renderizar o badge sem lançar exceção, sem aplicar nenhuma das 4 classes de cor do respectivo tipo, exibindo o texto recebido, ou nenhum texto quando o valor for `undefined`, `null` ou texto vazio.

### Requirement 4: Card do chamado

**User Story:** Como usuária, quero um card com o resumo de cada chamado, para que eu escolha qual abrir.

#### Acceptance Criteria

1. WHEN um Chamado é informado, THE Card SHALL exibir o título, o Badge_de_Status, o Badge_de_Prioridade, a Categoria, o solicitante e a data de criação do Chamado, cada um em um elemento separado e visível.
2. WHEN o responsável do Chamado é `null`, THE Card SHALL exibir o texto "Sem responsável" no lugar do nome do responsável.
3. WHEN o responsável do Chamado é um texto não vazio, THE Card SHALL exibir o nome do responsável exatamente como armazenado no Chamado.
4. WHEN a data de criação do Chamado é uma data válida, THE Card SHALL exibir a data de criação no formato de data e hora do locale `pt-BR` (dia/mês/ano, hora:minuto).
5. IF a data de criação do Chamado não é uma data válida, THEN THE Card SHALL exibir o texto "Data indisponível" no lugar da data e continuar exibindo os demais campos.
6. WHEN um Chamado é informado, THE Card SHALL conter exatamente um link para a Rota_Detalhe do Chamado, com o id do Chamado no hash.
7. THE Card SHALL exibir o título, o solicitante e o responsável como texto, sem interpretá-los como HTML, de modo que um valor como `<b>x</b>` apareça literalmente na tela e não crie elementos no DOM.

### Requirement 5: Renderização da lista de chamados

**User Story:** Como usuária, quero ver todos os chamados em uma lista, para que eu acompanhe o que está em andamento.

#### Acceptance Criteria

1. WHEN a Pagina_Lista é exibida, THE Pagina_Lista SHALL ler os Chamados por `listarTodos` do Repositorio exatamente 1 vez e exibir exatamente 1 Card para cada Chamado da lista resultante da filtragem e da ordenação, na ordem resultante da ordenação.
2. WHEN o Repositorio devolve uma lista com 0 Chamados, THE Pagina_Lista SHALL exibir uma mensagem em português informando que não há chamados, um link para a Rota_Novo e nenhum Card.
3. WHEN a filtragem devolve 0 Chamados e o Repositorio tem 1 ou mais Chamados, THE Pagina_Lista SHALL exibir uma mensagem em português informando que nenhum chamado corresponde aos filtros, nenhum Card, e manter inalterados os Filtros e o texto digitado no campo de busca.
4. IF `listarTodos` lança um erro, THEN THE Pagina_Lista SHALL exibir uma mensagem em português indicando a falha ao carregar os chamados em um elemento com `role="alert"`, não exibir nenhum Card e não exibir a mensagem de lista vazia nem a de filtros sem resultado.
5. THE Pagina_Lista SHALL exibir a quantidade de Chamados mostrados, como número inteiro igual ao número de Cards exibidos (0 quando nenhum Card é exibido), e atualizar esse número sempre que a lista exibida mudar.
6. THE Interface SHALL ler e gravar Chamados somente por meio do Repositorio, sem acessar o localStorage diretamente em `src/components`, `src/pages` ou `src/main.js` para dados de Chamados.
7. THE Interface SHALL ler e gravar o Usuario_Atual somente por meio da Sessao.

### Requirement 6: Formulário de novo chamado

**User Story:** Como solicitante, quero preencher um formulário para abrir um chamado, para que a equipe de atendimento receba meu problema.

#### Acceptance Criteria

1. THE Formulario_Novo_Chamado SHALL conter um campo de texto para o título, um campo de texto multilinha para a descrição, uma lista de seleção com as 5 Categorias de `CATEGORIAS` na ordem do Dominio, uma lista de seleção com as 4 Prioridades de `PRIORIDADES` na ordem do Dominio e um botão de envio.
2. THE Formulario_Novo_Chamado SHALL associar cada campo editável (título, descrição, categoria e prioridade) a exatamente um elemento `label` com texto visível não vazio.
3. THE Formulario_Novo_Chamado SHALL exibir o nome do Usuario_Atual como solicitante, em texto somente de leitura, e não oferecer campo de nome livre.
4. WHEN o formulário é enviado, THE Formulario_Novo_Chamado SHALL impedir o envio nativo do navegador que recarrega a página, montar os dados com título, descrição, categoria, prioridade e o nome do Usuario_Atual da Sessao como solicitante, e chamar `criarChamado` do Dominio uma única vez com esses dados e a Data_Atual.
5. WHEN `criarChamado` devolve `sucesso: true`, THE Pagina_Novo SHALL chamar `salvar` do Repositorio uma única vez com o Chamado criado e navegar para a Rota_Detalhe do Chamado salvo, usando o id devolvido pelo Repositorio.
6. IF `salvar` lança um erro, THEN THE Pagina_Novo SHALL exibir uma mensagem em português indicando a falha ao salvar em um elemento com `role="alert"`, manter os valores digitados nos campos e permanecer na Rota_Novo.
7. IF `criarChamado` devolve `sucesso: false`, THEN THE Pagina_Novo SHALL não chamar `salvar`, manter os valores digitados nos campos, permanecer na Rota_Novo e exibir os erros conforme o Requirement 7.
8. WHILE a Categoria não foi escolhida, THE Formulario_Novo_Chamado SHALL exibir na lista de categorias uma opção inicial selecionada, com valor vazio e texto em português que peça a escolha. WHILE a Prioridade não foi escolhida, THE Formulario_Novo_Chamado SHALL exibir o mesmo na lista de prioridades.
9. THE Formulario_Novo_Chamado SHALL oferecer um link para cancelar que, ao ser acionado, navega para a Rota_Lista sem chamar `criarChamado` nem `salvar`.

### Requirement 7: Exibição dos erros de validação

**User Story:** Como solicitante, quero ver qual campo está errado e por quê, para que eu corrija o formulário sem perder o que digitei.

#### Acceptance Criteria

1. IF `criarChamado` devolve `sucesso: false` com erros, THEN THE Formulario_Novo_Chamado SHALL exibir a mensagem de cada erro em um elemento de texto próximo ao campo indicado em `campo` do erro, com exatamente 1 mensagem por campo inválido. Se o Dominio devolver mais de um erro para o mesmo campo, THE Formulario_Novo_Chamado SHALL exibir apenas a mensagem do primeiro erro desse campo, na ordem devolvida pelo Dominio.
2. IF `criarChamado` devolve `sucesso: false`, THEN THE Formulario_Novo_Chamado SHALL manter nos campos os valores digitados pelo usuário, sem alterá-los nem apagá-los, e não chamar `salvar` do Repositorio.
3. WHEN um campo tem um erro exibido, THE Formulario_Novo_Chamado SHALL marcar o campo com `aria-invalid="true"` e definir em `aria-describedby` do campo o `id` do elemento que contém a mensagem de erro desse campo.
4. WHEN o formulário é enviado de novo, THE Formulario_Novo_Chamado SHALL remover todas as mensagens de erro da validação anterior, além de `aria-invalid` e da referência da mensagem em `aria-describedby`, antes de exibir as novas, de modo que um campo corrigido não exiba mais erro nem seja marcado como inválido.
5. WHEN o formulário é enviado com erros em pelo menos um campo digitável, THE Formulario_Novo_Chamado SHALL mover o foco do teclado para o primeiro campo com erro, na ordem visual do formulário.
6. IF `criarChamado` devolve um erro cujo `campo` é `solicitante`, THEN THE Formulario_Novo_Chamado SHALL exibir a mensagem em um elemento com `role="alert"` adjacente ao texto do solicitante, já que esse dado não é digitado, e não mover o foco para esse elemento.
7. THE Formulario_Novo_Chamado SHALL exibir o texto de cada mensagem de erro idêntico, caractere por caractere, ao devolvido pelo Dominio, sem reescrever as regras de validação.
8. IF `criarChamado` devolve um erro cujo `campo` não corresponde a nenhum campo do formulário nem a `solicitante` (por exemplo, `dataAtual`), THEN THE Formulario_Novo_Chamado SHALL exibir a mensagem desse erro em um elemento com `role="alert"` no início do formulário, sem descartar os demais erros nem os valores digitados.

### Requirement 8: Funções puras de filtragem e de ordenação no domínio

**User Story:** Como desenvolvedora, quero a filtragem e a ordenação como funções puras testadas no domínio, para que eu explique as regras sem depender do DOM.

#### Acceptance Criteria

1. THE Dominio SHALL expor em `src/domain` a função Filtrar_Chamados e a função Ordenar_Chamados, cada uma em um módulo com arquivo de teste Vitest ao lado, nomeado `<nome-do-módulo>.test.js`.
2. WHEN Filtrar_Chamados recebe uma lista de Chamados e Filtros, THE Filtrar_Chamados SHALL devolver uma nova lista, distinta por identidade da lista recebida, e manter a lista recebida, os Chamados e os Filtros com os mesmos valores de antes da chamada.
3. WHEN Ordenar_Chamados recebe uma lista de Chamados e uma Ordenacao, THE Ordenar_Chamados SHALL devolver uma nova lista, distinta por identidade da lista recebida, e manter a lista recebida e os Chamados com os mesmos valores e a mesma ordem de antes da chamada.
4. WHEN Filtrar_Chamados ou Ordenar_Chamados recebe uma lista vazia, THE função SHALL devolver uma lista vazia com 0 itens.
5. WHEN Ordenar_Chamados recebe uma lista de N Chamados, THE Ordenar_Chamados SHALL devolver uma lista com exatamente N Chamados, contendo os mesmos Chamados da lista recebida, sem omitir nem duplicar nenhum.
6. THE Filtrar_Chamados e THE Ordenar_Chamados SHALL ser funções puras: para as mesmas entradas devolvem o mesmo resultado, sem uso de DOM, localStorage ou leitura direta do relógio do sistema.
7. THE Filtrar_Chamados e THE Ordenar_Chamados SHALL usar as constantes `Status`, `PRIORIDADES` e `CATEGORIAS` do Dominio nas comparações, sem repetir textos literais dessas constantes.
8. IF a Ordenacao recebida pela Ordenar_Chamados não é "mais antigo primeiro" nem "mais recente primeiro", incluindo valor ausente, nulo ou indefinido, THEN THE Ordenar_Chamados SHALL aplicar a ordem "mais antigo primeiro" sem lançar erro.

### Requirement 9: Filtros por status, categoria e prioridade

**User Story:** Como atendente, quero filtrar a lista por status, categoria e prioridade, para que eu veja só os chamados que me interessam.

#### Acceptance Criteria

1. THE Barra_de_Controles SHALL oferecer uma lista de seleção para o Status, com a opção "Todos" e os 4 valores de Status, uma lista de seleção para a Categoria, com a opção "Todas" e os 5 valores de Categoria, e uma lista de seleção para a Prioridade, com a opção "Todas" e os 4 valores de Prioridade, cada uma com `label` de texto visível.
2. WHEN um Status é selecionado, THE Filtrar_Chamados SHALL devolver somente os Chamados cujo status é igual ao Status selecionado.
3. WHEN uma Categoria é selecionada, THE Filtrar_Chamados SHALL devolver somente os Chamados cuja categoria é igual à Categoria selecionada.
4. WHEN uma Prioridade é selecionada, THE Filtrar_Chamados SHALL devolver somente os Chamados cuja prioridade é igual à Prioridade selecionada.
5. WHEN nenhum filtro está selecionado e o Termo_de_Busca está vazio, THE Filtrar_Chamados SHALL devolver todos os Chamados recebidos, na mesma ordem.
6. WHEN 2 ou mais Filtros estão selecionados, THE Filtrar_Chamados SHALL devolver somente os Chamados que atendem a todos os Filtros selecionados ao mesmo tempo, preservando a ordem recebida.
7. WHEN o usuário altera um Filtro na Barra_de_Controles, THE Pagina_Lista SHALL atualizar a lista de Cards sem recarregar a página e sem nova leitura ao Repositorio.
8. WHEN a Pagina_Lista é aberta, THE Barra_de_Controles SHALL exibir todos os Filtros na opção "Todos" ou "Todas".
9. IF o valor de um Filtro não corresponde a nenhum dos valores válidos de Status, Categoria ou Prioridade nem à opção "Todos" ou "Todas", THEN THE Filtrar_Chamados SHALL ignorar esse Filtro e devolver os Chamados como se ele estivesse em "Todos" ou "Todas".

### Requirement 10: Busca por texto

**User Story:** Como usuária, quero buscar chamados por texto, para que eu encontre um chamado pelo título ou pela descrição.

#### Acceptance Criteria

1. THE Barra_de_Controles SHALL oferecer um campo de busca com `label` de texto visível.
2. WHEN o Termo_de_Busca tem ao menos 1 caractere após a remoção dos espaços do início e do fim, THE Filtrar_Chamados SHALL devolver somente os Chamados cujo título ou cuja descrição contém o Termo_de_Busca (sem os espaços do início e do fim) como trecho contínuo.
3. THE Filtrar_Chamados SHALL comparar o Termo_de_Busca com o título e a descrição sem diferenciar maiúsculas de minúsculas e sem diferenciar acentos, de modo que o termo "rede" encontre "Rede" e "réde", o termo "conexao" encontre "Conexão" e o termo "ÚLTIMO" encontre "ultimo".
4. THE Filtrar_Chamados SHALL ignorar acentos e cedilha na comparação, removendo as marcas diacríticas após a decomposição Unicode NFD, tanto do Termo_de_Busca quanto do título e da descrição, e SHALL comparar os demais caracteres de forma literal, sem alterar o texto exibido nos Cards nem na Pagina_Detalhe.
5. WHEN o Termo_de_Busca está vazio ou contém apenas espaços, THE Filtrar_Chamados SHALL tratar a busca como inativa e não excluir nenhum Chamado por causa dela.
6. WHEN o Termo_de_Busca e 1 ou mais Filtros estão ativos, THE Filtrar_Chamados SHALL devolver somente os Chamados que atendem à busca e a todos os Filtros ao mesmo tempo, e o resultado SHALL ser o mesmo qualquer que seja a ordem em que os critérios são aplicados.
7. THE Filtrar_Chamados SHALL tratar caracteres especiais de expressão regular no Termo_de_Busca, como `.`, `*`, `(`, `[` e `\`, como texto literal, sem lançar erro.
8. WHEN o usuário digita no campo de busca, THE Pagina_Lista SHALL atualizar a lista de Cards sem recarregar a página.

### Requirement 11: Ordenação da lista

**User Story:** Como atendente, quero que os chamados mais urgentes e mais antigos apareçam primeiro, para que eu atenda primeiro o que mais precisa de atenção.

#### Acceptance Criteria

1. WHEN a Pagina_Lista é aberta, THE Barra_de_Controles SHALL exibir um seletor de Ordenacao com exatamente duas opções, "Mais antigo primeiro" e "Mais recente primeiro", com `label` de texto visível associado ao seletor e com "Mais antigo primeiro" selecionada.
2. WHEN a Ordenacao é "mais antigo primeiro", THE Ordenar_Chamados SHALL ordenar os Chamados por prioridade da mais alta para a mais baixa (Crítica, Alta, Média, Baixa) e, dentro da mesma prioridade, pela data de criação da mais antiga para a mais recente.
3. WHEN a Ordenacao é "mais recente primeiro", THE Ordenar_Chamados SHALL ordenar os Chamados por prioridade da mais alta para a mais baixa (Crítica, Alta, Média, Baixa) e, dentro da mesma prioridade, pela data de criação da mais recente para a mais antiga.
4. THE Ordenar_Chamados SHALL posicionar todos os Chamados de prioridade Crítica antes de todos os Chamados de outras prioridades, para qualquer Ordenacao.
5. WHEN dois Chamados têm a mesma prioridade e a mesma data de criação, THE Ordenar_Chamados SHALL manter entre eles a mesma ordem relativa que tinham na lista recebida.
6. WHEN o usuário muda a Ordenacao, THE Pagina_Lista SHALL aplicar a Filtrar_Chamados e depois a Ordenar_Chamados e atualizar a lista de Cards sem recarregar a página.
7. THE Ordenar_Chamados SHALL usar a data de criação como referência de data e não a data de atualização.
8. IF um Chamado tem uma Prioridade fora dos valores de `PRIORIDADES`, THEN THE Ordenar_Chamados SHALL posicioná-lo depois de todos os Chamados de Prioridade válida, sem lançar exceção, e SHALL manter entre os Chamados de Prioridade inválida a ordem de data de criação da Ordenacao selecionada.

### Requirement 12: Página de detalhe do chamado

**User Story:** Como usuária, quero ver todas as informações de um chamado, para que eu entenda a situação dele.

#### Acceptance Criteria

1. WHEN a Rota_Detalhe é exibida e `buscarPorId` do Repositorio devolve um Chamado, THE Pagina_Detalhe SHALL exibir o título, a descrição, a Categoria, o Badge_de_Prioridade, o Badge_de_Status, o solicitante, o responsável, a data de criação e a data de atualização do Chamado.
2. WHEN o responsável do Chamado é `null`, THE Pagina_Detalhe SHALL exibir o texto "Sem responsável".
3. WHEN a Pagina_Detalhe exibe a descrição do Chamado, THE Pagina_Detalhe SHALL exibi-la como texto, preservando cada quebra de linha digitada pelo usuário, sem interpretar nenhum trecho como HTML (um valor como `<b>x</b>` é exibido literalmente, sem criar elementos).
4. WHEN a Rota_Detalhe é exibida e `buscarPorId` devolve um Chamado, THE Pagina_Detalhe SHALL exibir a quantidade de comentários do Chamado como número inteiro maior ou igual a 0 e SHALL NOT exibir nenhum campo de entrada nem botão para adicionar comentário.
5. IF `buscarPorId` devolve `null`, THEN THE Pagina_Detalhe SHALL exibir uma mensagem em português informando que o chamado não foi encontrado e um link para a Rota_Lista, sem exibir os dados do Chamado nem as Acoes_de_Status.
6. IF `buscarPorId` lança um erro, THEN THE Pagina_Detalhe SHALL exibir uma mensagem em português indicando falha ao carregar o chamado em um elemento com `role="alert"` e um link para a Rota_Lista, sem exibir os dados do Chamado nem as Acoes_de_Status.
7. WHEN a Rota_Detalhe é exibida, THE Pagina_Detalhe SHALL exibir um link para a Rota_Lista em qualquer resultado de `buscarPorId` (Chamado, `null` ou erro).
8. WHEN a Pagina_Detalhe exibe a data de criação ou a data de atualização, THE Pagina_Detalhe SHALL formatá-las com data e hora no locale `pt-BR` (por exemplo, `31/12/2024 14:05`).
9. IF a data de criação ou a data de atualização do Chamado não é uma data válida, THEN THE Pagina_Detalhe SHALL exibir o texto "Data indisponível" no lugar dessa data e continuar exibindo os demais campos do Chamado.

### Requirement 13: Ações de status por perfil

**User Story:** Como atendente, quero botões para assumir, avançar, reabrir e fechar um chamado, para que eu conduza o atendimento sem sair da tela de detalhe.

#### Acceptance Criteria

1. WHILE o Chamado exibido tem Status Aberto e `podeExecutar` da Sessao devolve verdadeiro para a ação de assumir, THE Pagina_Detalhe SHALL exibir o botão "Assumir".
2. WHILE o Chamado exibido tem Status Em andamento e `podeExecutar` da Sessao devolve verdadeiro para a ação de mudar status, THE Pagina_Detalhe SHALL exibir o botão "Avançar status".
3. WHILE o Chamado exibido tem Status Resolvido e `podeExecutar` da Sessao devolve verdadeiro para a ação de mudar status, THE Pagina_Detalhe SHALL exibir o botão "Reabrir".
4. WHILE o Chamado exibido tem Status Resolvido e `podeExecutar` da Sessao devolve verdadeiro para a ação de fechar, THE Pagina_Detalhe SHALL exibir o botão "Fechar".
5. WHILE o Chamado exibido tem Status Fechado, THE Pagina_Detalhe SHALL omitir todas as Acoes_de_Status e exibir uma mensagem em português informando que um chamado Fechado é definitivo.
6. WHILE `podeExecutar` da Sessao devolve falso para uma ação, THE Pagina_Detalhe SHALL omitir o botão dessa ação, mesmo que o Status do Chamado a permitisse.
7. WHEN o botão "Assumir" é acionado, THE Pagina_Detalhe SHALL chamar `assumirChamado` do Dominio exatamente uma vez com o Chamado, o Usuario_Atual da Sessao e a Data_Atual.
8. WHEN o botão "Avançar status" é acionado, THE Pagina_Detalhe SHALL chamar `mudarStatus` do Dominio exatamente uma vez com o Chamado, o Status Resolvido como destino, o Perfil atual da Sessao e a Data_Atual.
9. WHEN o botão "Fechar" é acionado, THE Pagina_Detalhe SHALL chamar `mudarStatus` do Dominio exatamente uma vez com o Chamado, o Status Fechado como destino, o Perfil atual da Sessao e a Data_Atual.
10. WHEN o botão "Reabrir" é acionado, THE Pagina_Detalhe SHALL chamar `reabrirChamado` do Dominio exatamente uma vez com o Chamado, o Perfil atual da Sessao e a Data_Atual.
11. WHEN o Usuario_Atual muda enquanto a Pagina_Detalhe está exibida, THE Pagina_Detalhe SHALL atualizar os botões de Acoes_de_Status conforme o Perfil do novo Usuario_Atual, sem recarregar a página.
12. THE Pagina_Detalhe SHALL decidir a visibilidade dos botões somente por `podeExecutar` da Sessao e pelo Status do Chamado, sem aplicar regra de permissão própria.
13. WHEN um botão de Acoes_de_Status é acionado, THE Pagina_Detalhe SHALL ler a Data_Atual nesse momento e passá-la ao Dominio como parâmetro, sem lê-la em nenhum outro momento.

### Requirement 14: Persistência das ações e exibição das recusas do domínio

**User Story:** Como atendente, quero que cada mudança seja gravada e que eu veja o motivo quando uma ação for recusada, para que eu entenda o que aconteceu.

#### Acceptance Criteria

1. WHEN uma Acao_de_Status devolve `sucesso: true`, THE Pagina_Detalhe SHALL chamar `atualizar` do Repositorio uma única vez com o Chamado devolvido pelo Dominio e, depois que `atualizar` concluir sem erro, exibir o novo Status, o responsável e a data de atualização desse Chamado e reavaliar os botões das Acoes_de_Status.
2. WHEN uma Acao_de_Status é concluída com sucesso, THE Pagina_Detalhe SHALL remover qualquer Mensagem_de_Motivo e qualquer mensagem de erro de gravação exibidas antes, de modo que nenhum elemento com `role="alert"` permaneça na tela.
3. IF o Dominio devolve `sucesso: false` para uma Acao_de_Status, THEN THE Pagina_Detalhe SHALL exibir a Mensagem_de_Motivo exatamente como devolvida pelo Dominio (comparação caractere a caractere), em um único elemento com `role="alert"`, e não chamar `atualizar` do Repositorio.
4. IF o Dominio devolve `sucesso: false`, THEN THE Pagina_Detalhe SHALL manter na tela, sem alteração de valor, o Status, o responsável e a data de atualização que o Chamado tinha antes da ação.
5. IF `atualizar` lança um erro, THEN THE Pagina_Detalhe SHALL exibir uma mensagem em português que informa a falha ao gravar, em um único elemento com `role="alert"`, e manter na tela, sem alteração de valor, o Status, o responsável e a data de atualização que o Chamado tinha antes da ação.
6. WHEN o botão "Avançar status" é acionado para um Chamado com Status Em andamento cuja lista de comentários tem 0 itens, THE Pagina_Detalhe SHALL exibir, em um elemento com `role="alert"`, a Mensagem_de_Motivo devolvida pelo Dominio que informa a necessidade de ao menos 1 comentário, mantendo o Status Em andamento. Esse comportamento é esperado até a Spec C oferecer a adição de comentários.
7. WHEN um dos botões das Acoes_de_Status é acionado, THE Pagina_Detalhe SHALL chamar o Dominio exatamente 1 vez por acionamento.
8. WHEN a Pagina_Lista é aberta depois de uma Acao_de_Status bem-sucedida, THE Pagina_Lista SHALL exibir o Card do Chamado com o Status e o responsável iguais aos gravados pelo Repositorio.
9. IF uma Acao_de_Status é recusada pelo Dominio ou `atualizar` lança um erro, THEN THE Pagina_Detalhe SHALL manter os botões das Acoes_de_Status disponíveis para um novo acionamento, e o Repositorio SHALL conservar o Chamado com os mesmos valores que tinha antes da ação.

### Requirement 15: Segurança dos textos exibidos

**User Story:** Como responsável pelo produto, quero que textos digitados nunca sejam executados como HTML, para que o painel não tenha falhas de injeção de script (XSS).

#### Acceptance Criteria

1. WHEN a Interface insere título, descrição, nome de usuário, nome do responsável ou mensagem de erro no DOM, THE Interface SHALL usar somente `textContent`, `createElement` ou `createTextNode`.
2. THE Interface SHALL manter o código de `src/components`, `src/pages` e `src/main.js` com 0 ocorrências de `innerHTML`, `outerHTML` ou `insertAdjacentHTML` aplicadas a texto vindo do usuário ou do Repositorio.
3. WHEN um título ou uma descrição contém marcações como `<script>` ou `<img onerror=...>`, THE Interface SHALL exibir o conteúdo caractere por caractere como texto literal, sem criar nenhum elemento a partir dele e sem executar nenhum script ou manipulador de evento.
4. WHEN o id de um Chamado é usado no hash de um link, THE Interface SHALL codificar o id com `encodeURIComponent`.
5. WHEN a Rota_Detalhe é lida a partir do hash, THE Roteador SHALL decodificar o id com `decodeURIComponent`, de modo que um id com caracteres reservados (como `?`, `#`, `%` ou espaço) seja recuperado idêntico ao original.
6. IF o hash da Rota_Detalhe contém uma sequência de escape malformada (por exemplo, `%` não seguido de dois dígitos hexadecimais), THEN THE Roteador SHALL exibir a mensagem de página não encontrada, sem lançar exceção, sem consultar o Repositorio e sem alterar os dados armazenados.

### Requirement 16: Estilo, acessibilidade e idioma

**User Story:** Como usuária, quero uma interface legível e navegável por teclado, para que eu use o painel com conforto.

#### Acceptance Criteria

1. THE Interface SHALL aplicar o estilo por arquivos CSS simples, sem biblioteca de estilos e sem estilos embutidos no atributo `style` dos elementos.
2. THE Interface SHALL usar cores de texto e de fundo com razão de contraste de ao menos 4,5:1 para texto com menos de 24 px (ou menos de 18,66 px em negrito), e de ao menos 3:1 para texto grande e para bordas e ícones de componentes de interface.
3. WHEN um link, botão ou campo recebe o foco do teclado, THE Interface SHALL exibir um indicador de foco com contorno de ao menos 2 px e razão de contraste de ao menos 3:1 em relação à cor de fundo adjacente.
4. THE Interface SHALL associar cada campo de formulário, filtro, campo de busca e seletor a exatamente um elemento `label` com texto visível não vazio, vinculado pelo atributo `for` ao `id` do controle.
5. THE Interface SHALL usar os elementos semânticos de HTML `header`, `main`, `nav`, `form`, `button` e `a` para as áreas e controles correspondentes, com exatamente um elemento `main` por página, ações usando `button` e navegação usando `a`.
6. THE Interface SHALL escrever todos os textos exibidos ao usuário, incluindo mensagens de erro, rótulos, textos de botões e mensagens de estado vazio, em português do Brasil, e declarar o idioma `pt-BR` no atributo `lang` do elemento `html`.
7. THE Interface SHALL permitir que todos os links, botões e campos sejam alcançados com a tecla Tab (e Shift+Tab no sentido inverso) e acionados com Enter ou Espaço, sem uso de mouse, na ordem visual de leitura e sem armadilha de foco.
8. THE Interface SHALL escrever o código-fonte, os comentários e os nomes de variáveis, funções e arquivos em português, exceto palavras reservadas da linguagem e nomes de APIs externas.
9. IF um controle é desabilitado ou apresenta erro de validação, THEN THE Interface SHALL indicar o estado por texto visível, além da cor.

### Requirement 17: Testes e dependências

**User Story:** Como desenvolvedora, quero testes determinísticos para Componentes, Paginas e funções de domínio, para que eu confie nas mudanças e explique o que cada teste cobre.

#### Acceptance Criteria

1. THE Sistema SHALL testar os Componentes, as Paginas e as funções de domínio com Vitest, usando ambiente jsdom para Componentes e Paginas, em arquivos `<nome-do-módulo>.test.js` no mesmo diretório do módulo testado, com ao menos 1 teste para cada função exportada.
2. THE Sistema SHALL escrever testes parametrizados com listas fixas de casos (mínimo de 3 casos por lista) e `it.each`, sem `Math.random` e sem laço (`for`, `while`, `forEach`) dentro de um único `it`.
3. THE Sistema SHALL escrever cada teste de regra de negócio de modo que, ao remover ou inverter a regra coberta no código, ao menos 1 teste que a cobre falhe.
4. THE Sistema SHALL testar os Componentes e as Paginas com Repositorio e Sessao criados sobre um armazenamento em memória, com 0 leituras e 0 escritas no `localStorage` do navegador durante a execução dos testes.
5. THE Sistema SHALL testar as Paginas passando a Data_Atual como valor fixo informado pelo teste, de modo que o resultado seja o mesmo quando o relógio do sistema é alterado para qualquer outra data.
6. THE Sistema SHALL adicionar o `jsdom` como única dependência de desenvolvimento nova, já aprovada, em `devDependencies` do `package.json`.
7. IF um PR exigir uma dependência além do `jsdom`, THEN THE Sistema SHALL registrar a justificativa no PR e não adicionar a dependência até a desenvolvedora confirmar.
8. THE Sistema SHALL usar JavaScript com ES Modules, com 0 arquivos `.ts` ou `.tsx` e sem framework de UI.
9. WHEN um PR for finalizado, THE Sistema SHALL terminar com código de saída 0 em `npm run format`, `npm run lint` e `npm test`.
10. THE Sistema SHALL cobrir com testes de domínio da Filtrar_Chamados ao menos estes casos: filtros combinados (2 ou mais filtros ao mesmo tempo), Termo_de_Busca combinado com filtros, lista de entrada vazia, Termo_de_Busca com caracteres especiais tratados como texto literal, sem erro, e busca sem diferenciar acentos nem maiúsculas e minúsculas nos dois sentidos (termo sem acento encontrando texto com acento, como "conexao" e "Conexão", termo com acento encontrando texto sem acento, como "ÚLTIMO" e "ultimo", e termo em maiúsculas encontrando texto em minúsculas e o inverso).
11. THE Sistema SHALL cobrir com testes da Ordenar_Chamados ao menos estes casos: prioridade Crítica antes das demais em cada uma das duas Ordenacoes, ordem por data dentro de cada prioridade, chamados com prioridade e data iguais mantendo a ordem relativa da lista de entrada, e lista recebida com conteúdo e ordem iguais antes e depois da chamada.
