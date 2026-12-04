# Requirements Document

## Introduction

Esta spec cobre a base de domínio e dados do Painel de Chamados, um mini help desk interno. Ela corresponde aos PRs 4 a 7 do plano do projeto (`docs/plano-do-projeto.md`, seção 7) e implementa as regras de negócio da seção 2 do plano, que são decisões já tomadas e não são alteradas aqui.

O escopo inclui:

- o modelo do chamado e suas validações (PR 4);
- as regras de status e as permissões por perfil, checadas no domínio (PR 5);
- o contrato do repositório em JSDoc e a implementação em localStorage, acessada somente por `src/services` (PR 6);
- a sessão de usuário e perfil em `src/session`, com uma lista fixa de usuários de demonstração, cada um com nome e Perfil (PR 7).

Ficam fora do escopo: lista, formulário, filtros, detalhe, resumo, alerta de parado e ordenação (regras 6 e 7 do plano), que pertencem às specs B e C. A adição de comentários como funcionalidade também fica fora. Esta spec apenas garante que a lista de comentários exista no modelo e que a regra 8 a consulte.

As regras de domínio ficam em `src/domain` como funções puras, sem DOM e sem localStorage, com testes Vitest ao lado (`*.test.js`). Funções que dependem de data recebem a data atual como parâmetro.

Não há login nem nome digitado nesta fase. O solicitante do Chamado e o responsável (quem assume) vêm do usuário atual da Sessao. O campo de nome livre, o login e a criação de usuários ficam para o futuro. Os dados dos Chamados ficam em localStorage, acessados somente via `src/services`. A Sessao (`src/session`) guarda apenas o usuário atual.

## Glossary

- **Sistema**: Conjunto formado pelo Dominio, pelo Repositorio e pela Sessao do Painel de Chamados.
- **Dominio**: Módulo `src/domain`, composto por funções puras sem DOM e sem localStorage.
- **Chamado**: Registro de solicitação com título, descrição, categoria, prioridade, status, solicitante, responsável, data de criação, data de atualização e lista de comentários.
- **Comentario**: Item da lista de comentários de um Chamado, com autor, texto e data.
- **Perfil**: Papel de um Usuario. Os valores possíveis são Solicitante e Atendente, expostos pelo Dominio como constantes exportadas e comparados de forma sensível a maiúsculas e minúsculas.
- **Usuario**: Objeto com nome e Perfil. O nome identifica o Usuario e é único na Lista_de_Usuarios.
- **Lista_de_Usuarios**: Lista fixa de Usuarios de demonstração, com alguns Solicitantes e alguns Atendentes (por exemplo, "Ana" Solicitante e "Carlos" Atendente), definida em `src/session`.
- **Usuario_Atual**: Usuario escolhido no seletor da Sessao. O Perfil atual é o Perfil do Usuario_Atual.
- **Solicitante**: Perfil que abre chamados e comenta.
- **Atendente**: Perfil que assume chamados, muda status, fecha chamados e comenta.
- **Status**: Situação do Chamado. Os valores possíveis são Aberto, Em andamento, Resolvido e Fechado.
- **Categoria**: Classificação do Chamado. Os valores possíveis são Hardware, Software, Rede, Acesso e Outros.
- **Prioridade**: Urgência do Chamado. Os valores possíveis são Baixa, Média, Alta e Crítica.
- **Validador**: Função do Dominio que verifica os dados de um Chamado e devolve a lista de erros encontrados.
- **Regras_de_Status**: Funções do Dominio que decidem e aplicam transições de Status e as permissões por Perfil.
- **Repositorio**: Contrato documentado em JSDoc, em `src/services`, para ler e gravar Chamados.
- **Repositorio_LocalStorage**: Implementação do Repositorio que persiste os Chamados no localStorage do navegador.
- **Sessao**: Módulo `src/session` que guarda e informa o Usuario_Atual e, a partir dele, o Perfil atual.
- **Data_Atual**: Data e hora recebidas como parâmetro pelas funções do Dominio que dependem de data.

## Requirements

### Requirement 1: Modelo e criação do chamado

**User Story:** Como desenvolvedora, quero um modelo de chamado completo e uma função de criação, para que todo chamado nasça com os campos e valores iniciais corretos.

#### Acceptance Criteria

1. WHEN os dados informados para um novo Chamado são aprovados pelo Validador sem nenhum erro e uma Data_Atual válida é informada, THE Dominio SHALL criar e devolver um Chamado com título (conforme o critério 6), descrição, categoria, prioridade e solicitante iguais aos dados informados, em que o solicitante é o nome do Usuario_Atual informado pela chamada e não um nome digitado.
2. WHEN um Chamado é criado, THE Dominio SHALL definir o Status como Aberto.
3. WHEN um Chamado é criado, THE Dominio SHALL definir o responsável como sem valor (null).
4. WHEN um Chamado é criado, THE Dominio SHALL definir a lista de comentários como uma lista vazia, com 0 itens.
5. WHEN um Chamado é criado, THE Dominio SHALL definir a data de criação e a data de atualização com o mesmo valor da Data_Atual informada.
6. WHEN o título informado contém espaços no início ou no fim, THE Dominio SHALL gravar o título sem esses espaços e sem alterar os demais caracteres.
7. IF os dados informados para a criação de um Chamado são recusados pelo Validador, THEN THE Dominio SHALL recusar a criação, não devolver nenhum Chamado e devolver a lista com um erro para cada campo inválido.
8. IF a Data_Atual está ausente ou não é uma data válida, THEN THE Dominio SHALL recusar a criação, não devolver nenhum Chamado e informar em português que a Data_Atual é inválida.
9. WHEN um Chamado é criado, THE Dominio SHALL deixar o identificador do Chamado sem valor, porque o Repositorio atribui o identificador ao salvar o Chamado.
10. WHEN um Chamado é criado ou a criação é recusada, THE Dominio SHALL manter inalterados o objeto de dados e a Data_Atual recebidos.

### Requirement 2: Validação do título

**User Story:** Como solicitante, quero que o título do chamado seja validado, para que todo chamado tenha uma identificação mínima compreensível.

#### Acceptance Criteria

1. WHEN o título informado é do tipo texto e tem 5 ou mais caracteres após a remoção dos espaços do início e do fim (por exemplo, "abcde" com 5 caracteres é aceito), THE Validador SHALL aceitar o título sem devolver erro de título e sem lançar exceção.
2. IF o título informado é do tipo texto e tem de 1 a 4 caracteres após a remoção dos espaços do início e do fim (por exemplo, "abcd" com 4 caracteres é rejeitado), THEN THE Validador SHALL devolver um erro de título com mensagem não vazia em português indicando o mínimo de 5 caracteres, sem lançar exceção.
3. IF o título informado está ausente (valor indefinido ou nulo), é um texto vazio ou é um texto que contém apenas espaços, THEN THE Validador SHALL devolver um erro de título com mensagem não vazia em português indicando que o título é obrigatório, sem lançar exceção.
4. IF o título informado está presente e não é do tipo texto (por exemplo, número, booleano, objeto ou lista), THEN THE Validador SHALL devolver um erro de título com mensagem não vazia em português indicando que o título deve ser um texto, sem lançar exceção.
5. WHEN o Validador avalia um título, THE Validador SHALL manter inalterado o valor de título recebido, sem modificar o objeto de entrada.

### Requirement 3: Validação da descrição

**User Story:** Como solicitante, quero que a descrição do chamado seja obrigatória, para que o atendente entenda o problema.

#### Acceptance Criteria

1. WHEN a descrição informada é um texto com ao menos 1 caractere após a remoção dos espaços, tabulações e quebras de linha do início e do fim, THE Validador SHALL aceitar a descrição e não incluir nenhum erro de descrição na lista de erros.
2. IF a descrição informada é indefinida, nula, um texto vazio ou um texto composto apenas de espaços, tabulações e quebras de linha, THEN THE Validador SHALL incluir na lista de erros exatamente um erro associado ao campo descrição, com mensagem em português indicando que a descrição é obrigatória, sem lançar exceção.
3. IF a descrição informada é de um tipo diferente de texto e não é indefinida nem nula (como número, booleano, objeto ou lista), THEN THE Validador SHALL incluir na lista de erros exatamente um erro associado ao campo descrição, com mensagem em português indicando que a descrição deve ser um texto, sem lançar exceção.

### Requirement 4: Categoria, prioridade e solicitante

**User Story:** Como solicitante, quero escolher categoria e prioridade a partir de listas fixas, para que os chamados sejam classificados de forma consistente.

#### Acceptance Criteria

1. THE Dominio SHALL expor a lista de Categorias com exatamente 5 valores, na ordem Hardware, Software, Rede, Acesso e Outros.
2. THE Dominio SHALL expor a lista de Prioridades com exatamente 4 valores, na ordem Baixa, Média, Alta e Crítica.
3. WHEN a categoria informada é idêntica, com distinção de maiúsculas, minúsculas e acentos, a um dos valores da lista de Categorias, THE Validador SHALL aceitar a categoria.
4. WHEN a prioridade informada é idêntica, com distinção de maiúsculas, minúsculas e acentos, a um dos valores da lista de Prioridades, THE Validador SHALL aceitar a prioridade.
5. IF a categoria informada está ausente ou não é idêntica a nenhum valor da lista de Categorias, THEN THE Validador SHALL devolver um erro de categoria com mensagem em português e manter os dados informados sem alteração.
6. IF a prioridade informada está ausente ou não é idêntica a nenhum valor da lista de Prioridades, THEN THE Validador SHALL devolver um erro de prioridade com mensagem em português e manter os dados informados sem alteração.
7. IF o solicitante informado (nome do Usuario_Atual) está ausente, vazio, contém apenas espaços ou não é um texto, THEN THE Validador SHALL devolver um erro de solicitante com mensagem em português.
8. WHEN o solicitante informado tem ao menos 1 caractere após a remoção dos espaços do início e do fim, THE Validador SHALL aceitar o solicitante.
9. IF 2 ou mais campos do Chamado são inválidos, THEN THE Validador SHALL devolver, na mesma resposta, exatamente 1 erro para cada campo inválido, sem interromper a validação no primeiro erro encontrado.

### Requirement 5: Transições de status

**User Story:** Como atendente, quero que o status avance em uma ordem definida, para que o andamento do chamado seja previsível.

#### Acceptance Criteria

1. THE Regras_de_Status SHALL definir a ordem de avanço Aberto, Em andamento, Resolvido e Fechado, em que o próximo Status de um Chamado é o que vem imediatamente depois do seu Status atual na ordem e o Status Fechado não possui próximo Status.
2. WHEN um Atendente solicita a mudança de um Chamado Em andamento para Resolvido e o Chamado possui ao menos um Comentario na lista de comentários, THE Regras_de_Status SHALL devolver o Chamado com Status Resolvido.
3. WHEN um Atendente solicita a mudança de um Chamado Resolvido para Fechado, THE Regras_de_Status SHALL devolver o Chamado com Status Fechado.
4. IF a mudança solicitada para um Chamado não é o próximo Status da ordem e não é a reabertura de um Chamado Resolvido, ou se o Status solicitado não é um dos valores Aberto, Em andamento, Resolvido ou Fechado, THEN THE Regras_de_Status SHALL recusar a mudança e devolver um resultado de recusa com o motivo em português, sem lançar exceção.
5. IF um Atendente solicita a mudança de um Chamado Em andamento para Resolvido e a lista de comentários do Chamado está vazia, THEN THE Regras_de_Status SHALL recusar a mudança e devolver um resultado de recusa com motivo em português indicando que é necessário ao menos um Comentario.
6. WHEN uma mudança de Status é aplicada com sucesso, THE Regras_de_Status SHALL definir a data de atualização do Chamado devolvido com o valor da Data_Atual informada e manter inalterados os demais campos do Chamado, exceto o Status.
7. WHEN uma mudança de Status é aplicada com sucesso, THE Regras_de_Status SHALL devolver um novo objeto de Chamado e manter inalterado o objeto recebido, de modo que a comparação campo a campo do objeto recebido antes e depois da chamada não encontre diferenças.
8. IF a mudança de Status é recusada, THEN THE Regras_de_Status SHALL manter inalterados o Chamado recebido, incluindo seu Status e sua data de atualização, e não devolver nenhum Chamado modificado.

### Requirement 6: Reabertura de chamado resolvido

**User Story:** Como atendente, quero reabrir um chamado resolvido, para que eu retome o atendimento quando a solução não funcionou.

#### Acceptance Criteria

1. WHEN um Atendente solicita a reabertura de um Chamado Resolvido, THE Regras_de_Status SHALL devolver um novo objeto de Chamado com Status Em andamento e manter inalterado o objeto recebido.
2. WHEN um Chamado Resolvido é reaberto, THE Regras_de_Status SHALL manter o responsável, os comentários e a data de criação do Chamado com os mesmos valores do Chamado recebido.
3. WHEN um Chamado Resolvido é reaberto, THE Regras_de_Status SHALL definir a data de atualização do Chamado com o valor da Data_Atual informada.
4. IF um Solicitante solicita a reabertura de um Chamado Resolvido, THEN THE Regras_de_Status SHALL recusar a reabertura, informar o motivo em português e manter inalterados o Chamado recebido e sua data de atualização.
5. IF a reabertura é solicitada para um Chamado com Status diferente de Resolvido, THEN THE Regras_de_Status SHALL recusar a reabertura, informar o motivo em português e manter inalterados o Chamado recebido e sua data de atualização.

### Requirement 7: Chamado fechado é definitivo

**User Story:** Como atendente, quero que um chamado fechado nunca seja reaberto, para que o encerramento seja definitivo.

#### Acceptance Criteria

1. IF qualquer mudança de Status é solicitada para um Chamado Fechado, para qualquer Status de destino (Aberto, Em andamento, Resolvido ou Fechado) e para qualquer Perfil válido, THEN THE Regras_de_Status SHALL recusar a mudança, informar um motivo em português que indique que o Chamado está Fechado e manter inalterados o Chamado recebido, seu Status e sua data de atualização.
2. IF a reabertura é solicitada para um Chamado Fechado, para qualquer Perfil válido, THEN THE Regras_de_Status SHALL recusar a reabertura, informar um motivo em português que indique que um Chamado Fechado nunca é reaberto e manter inalterados o Chamado recebido, seu Status e sua data de atualização.

### Requirement 8: Assumir chamado

**User Story:** Como atendente, quero assumir um chamado aberto, para que eu me torne o responsável e o atendimento comece.

#### Acceptance Criteria

1. WHEN o Usuario_Atual com Perfil Atendente assume um Chamado Aberto, THE Regras_de_Status SHALL devolver o Chamado com Status Em andamento.
2. WHEN o Usuario_Atual com Perfil Atendente assume um Chamado Aberto, THE Regras_de_Status SHALL definir o responsável do Chamado com o nome desse Usuario, sem pedir um nome digitado.
3. WHEN um Chamado é assumido com sucesso, THE Regras_de_Status SHALL definir a data de atualização com o valor da Data_Atual informada e manter inalterados os demais campos do Chamado, incluindo a data de criação.
4. IF um Chamado com Status Em andamento, Resolvido ou Fechado é assumido, THEN THE Regras_de_Status SHALL recusar a ação e informar o motivo em português.
5. IF o Usuario informado para assumir está ausente, não é um objeto ou tem nome ausente, que não é texto ou com zero caracteres após remover os espaços do início e do fim, THEN THE Regras_de_Status SHALL recusar a ação e informar o motivo em português.
6. WHEN um Chamado é assumido com sucesso, THE Regras_de_Status SHALL devolver um novo objeto de Chamado e manter inalterado o objeto recebido.
7. IF a ação de assumir é recusada, THEN THE Regras_de_Status SHALL manter inalterados o Chamado recebido, seu responsável, seu Status e sua data de atualização.
8. THE Regras_de_Status SHALL obter o Perfil usado na permissão de assumir a partir do Perfil do Usuario informado, sem receber um Perfil separado para essa ação.

### Requirement 9: Permissões por perfil no domínio

**User Story:** Como responsável pelo produto, quero que as permissões por perfil sejam checadas no domínio, para que a regra valha mesmo que a interface não a imponha.

#### Acceptance Criteria

1. IF um Solicitante tenta assumir um Chamado, THEN THE Regras_de_Status SHALL recusar a ação, informar o motivo em português e manter inalterado o Chamado recebido.
2. IF um Solicitante tenta mudar o Status de um Chamado para qualquer Status, THEN THE Regras_de_Status SHALL recusar a mudança, informar o motivo em português e manter inalterado o Chamado recebido.
3. IF um Solicitante tenta fechar um Chamado Resolvido, THEN THE Regras_de_Status SHALL recusar a ação, informar o motivo em português e manter inalterado o Chamado recebido.
4. IF o Perfil informado a uma função de Regras_de_Status está ausente, é vazio ou não é exatamente "Solicitante" nem "Atendente" (a comparação diferencia maiúsculas de minúsculas), THEN THE Regras_de_Status SHALL recusar a ação, informar o motivo em português e manter inalterado o Chamado recebido.
5. THE Regras_de_Status SHALL receber o Perfil como parâmetro de cada função que muda o Status, reabre ou fecha um Chamado, e SHALL receber o Usuario (com nome e Perfil) na função que assume um Chamado.
6. THE Dominio SHALL expor uma função que recebe um Perfil e uma ação (assumir, mudar Status ou fechar) e devolve verdadeiro somente quando o Perfil é Atendente, para que a interface consulte a mesma regra.
7. IF a função de permissões do Dominio recebe um Perfil inválido, ausente ou uma ação que não é assumir, mudar Status nem fechar, THEN THE Dominio SHALL devolver falso, sem lançar erro.
8. IF o Perfil informado não tem permissão para a ação solicitada e o Chamado também viola outra regra de Status, THEN THE Regras_de_Status SHALL recusar a ação informando o motivo de permissão, antes de avaliar as regras de transição e de comentário.
9. THE Dominio SHALL exportar constantes para os Perfis (Solicitante e Atendente), para os Status e para as ações (assumir, mudar Status e fechar), e SHALL usar essas constantes em todas as comparações, sem repetir textos literais nas regras.

### Requirement 10: Resolver exige comentário

**User Story:** Como atendente, quero que o chamado só seja resolvido com ao menos um comentário, para que toda resolução tenha um registro do que foi feito.

#### Acceptance Criteria

1. IF a mudança para Resolvido é solicitada para um Chamado cuja lista de comentários tem 0 itens, THEN THE Regras_de_Status SHALL recusar a mudança, informar em português um motivo que indique a falta de comentário e manter inalterados o Chamado recebido e sua data de atualização.
2. WHEN um Atendente solicita a mudança de um Chamado Em andamento para Resolvido e a lista de comentários do Chamado tem 1 ou mais itens, THE Regras_de_Status SHALL aceitar a mudança quanto à regra de comentário.
3. IF a lista de comentários do Chamado está ausente, é nula ou não é uma lista, THEN THE Regras_de_Status SHALL tratar a lista como vazia e aplicar o critério 1.
4. WHEN a reabertura de um Chamado Resolvido ou a mudança para um Status diferente de Resolvido é solicitada, THE Regras_de_Status SHALL aplicar essas ações sem consultar a lista de comentários.

### Requirement 11: Contrato do repositório

**User Story:** Como desenvolvedora, quero um contrato de repositório documentado em JSDoc, para que a interface dependa do contrato e eu possa trocar o localStorage por outro armazenamento no futuro.

#### Acceptance Criteria

1. THE Repositorio SHALL documentar em JSDoc o tipo Chamado com os campos título, descrição, categoria, prioridade, status, solicitante, responsável, data de criação, data de atualização e lista de Comentarios, o tipo Comentario com seus campos, e, para cada operação, o nome, os tipos dos parâmetros e o tipo do valor devolvido.
2. THE Repositorio SHALL definir exatamente quatro operações: listar todos os Chamados, buscar um Chamado por identificador, salvar um novo Chamado e atualizar um Chamado existente.
3. THE Repositorio SHALL documentar em JSDoc que a operação de buscar devolve `null` quando não existe Chamado com o identificador informado, e que a operação de listar devolve uma lista vazia quando não há Chamados armazenados.
4. THE Repositorio SHALL documentar em JSDoc, para cada operação, os erros que ela pode lançar, incluindo o erro de Chamado inexistente na operação de atualizar e o erro de falha de armazenamento em todas as operações.
5. WHEN um novo Chamado é salvo, THE Repositorio SHALL atribuir ao Chamado um identificador diferente do de todos os Chamados já armazenados, armazenar o Chamado e devolver o Chamado com esse identificador.
6. THE Sistema SHALL ler e gravar os dados dos Chamados somente por meio do código em `src/services`, sem nenhum acesso direto ao localStorage para esses dados a partir de `src/components`, `src/pages`, `src/session` ou `src/domain`.
7. IF a operação de atualizar recebe um identificador que não corresponde a nenhum Chamado armazenado, THEN THE Repositorio SHALL lançar um erro indicando que o Chamado não foi encontrado e manter inalterados todos os Chamados armazenados.
8. IF o armazenamento está indisponível, está cheio ou contém dados ilegíveis durante uma operação, THEN THE Repositorio SHALL lançar um erro indicando falha de armazenamento e manter inalterados os Chamados armazenados antes da operação.

### Requirement 12: Repositório em localStorage

**User Story:** Como usuário, quero que meus chamados permaneçam depois de recarregar a página, para que eu não perca o trabalho.

#### Acceptance Criteria

1. THE Repositorio_LocalStorage SHALL implementar todas as operações do contrato do Repositorio.
2. WHEN um Chamado é salvo ou atualizado, THE Repositorio_LocalStorage SHALL gravar a coleção completa de Chamados no localStorage em formato JSON sob uma única chave da aplicação, de modo que uma leitura imediata da chave devolva um JSON válido contendo todos os Chamados existentes.
3. WHEN os Chamados são listados após uma nova carga da página, THE Repositorio_LocalStorage SHALL devolver os mesmos Chamados gravados anteriormente, com todos os campos de data como objetos Date válidos (getTime() diferente de NaN) e não como texto.
4. FOR ALL Chamados válidos, gravar o Chamado e depois lê-lo SHALL produzir um Chamado profundamente igual ao original, incluindo todos os comentários (conteúdo, autor e ordem) e todas as datas com o mesmo valor em milissegundos (propriedade de ida e volta).
5. WHEN a chave da aplicação não existe no localStorage, THE Repositorio_LocalStorage SHALL devolver uma lista vazia (0 Chamados) ao listar Chamados, sem lançar erro e sem criar a chave.
6. IF o conteúdo gravado sob a chave da aplicação não é um JSON válido, THEN THE Repositorio_LocalStorage SHALL lançar um erro com mensagem em português indicando que os dados armazenados estão corrompidos e SHALL manter o conteúdo gravado byte a byte inalterado.
7. IF a atualização é pedida para um identificador que não existe, THEN THE Repositorio_LocalStorage SHALL lançar um erro com mensagem em português indicando que o Chamado não foi encontrado e SHALL manter a coleção gravada inalterada.
8. WHEN dois Chamados são salvos em sequência, THE Repositorio_LocalStorage SHALL atribuir identificadores diferentes aos dois Chamados, inclusive quando a página é recarregada (nova instância do repositório sobre o mesmo armazenamento) entre os dois salvamentos.
9. IF a gravação no localStorage falha (por exemplo, por cota excedida ou armazenamento indisponível), THEN THE Repositorio_LocalStorage SHALL lançar um erro com mensagem em português indicando falha ao gravar e SHALL manter inalterado o conteúdo gravado anteriormente sob a chave da aplicação.
10. THE Repositorio_LocalStorage SHALL receber o objeto de armazenamento como parâmetro de criação, para que os testes usem um armazenamento em memória, e SHALL acessar o localStorage global somente quando nenhum armazenamento for informado.

### Requirement 13: Sessão de usuário e perfil

**User Story:** Como usuário, quero escolher meu usuário de demonstração em um seletor, para que o painel se comporte como Solicitante ou como Atendente sem exigir login nem digitar nome.

#### Acceptance Criteria

1. THE Sessao SHALL oferecer no seletor exatamente os Usuarios da Lista_de_Usuarios, na ordem da lista, mostrando o nome e o Perfil de cada um.
2. WHEN o usuário escolhe um Usuario no seletor, THE Sessao SHALL definir o Usuario_Atual com o Usuario escolhido em até 100 ms, sem exigir login, senha, nome digitado ou outra confirmação.
3. THE Sessao SHALL informar o Perfil atual como o Perfil do Usuario_Atual, sem guardar o Perfil separadamente.
4. WHEN o usuário escolhe um Usuario, THE Sessao SHALL gravar a escolha (somente o nome do Usuario_Atual) no armazenamento do navegador de modo que, após a página ser recarregada, o Usuario_Atual seja o Usuario escolhido.
5. WHEN a Sessao é iniciada e não há valor guardado no armazenamento do navegador, THE Sessao SHALL definir como Usuario_Atual o primeiro Usuario da Lista_de_Usuarios com Perfil Solicitante.
6. IF o valor guardado não é exatamente o nome de um Usuario da Lista_de_Usuarios (a comparação diferencia maiúsculas de minúsculas, e valor vazio ou ausente também é inválido), THEN THE Sessao SHALL definir como Usuario_Atual o primeiro Usuario da Lista_de_Usuarios com Perfil Solicitante e ignorar o valor guardado.
7. WHEN o Usuario_Atual muda para um Usuario diferente do anterior, THE Sessao SHALL notificar uma vez cada componente registrado para receber a mudança, informando o novo Usuario_Atual, em até 100 ms.
8. WHEN a interface consulta as ações permitidas ao Usuario_Atual, THE Sessao SHALL obter o resultado chamando a função de permissões do Dominio com o Perfil do Usuario_Atual, sem aplicar regra de permissão própria.
9. THE Sessao SHALL realizar toda leitura e gravação do Usuario_Atual no armazenamento do navegador somente por código dentro de `src/session`, e SHALL guardar apenas o Usuario_Atual, sem dados de Chamados.
10. WHEN o seletor é exibido, THE Sessao SHALL mostrar o Usuario_Atual como a única opção selecionada.
11. WHILE o Perfil atual é Solicitante, THE Sessao SHALL exibir uma mensagem informando que as ações de assumir, mudar Status e fechar não estão disponíveis.
12. IF a leitura ou a gravação no armazenamento do navegador falha, THEN THE Sessao SHALL manter o Usuario_Atual em memória durante a página aberta, usar o primeiro Solicitante da Lista_de_Usuarios como Usuario_Atual quando a leitura falhar e não interromper a exibição do painel.
13. THE Sessao SHALL fornecer o nome do Usuario_Atual para ser usado como solicitante na criação de um Chamado e o Usuario_Atual para ser usado ao assumir um Chamado, sem oferecer campo de nome livre.

### Requirement 14: Domínio puro e testado

**User Story:** Como desenvolvedora, quero que o domínio seja puro e testado, para que eu explique e confie nas regras sem depender do navegador ou do relógio.

#### Acceptance Criteria

1. THE Dominio SHALL implementar suas regras como funções puras, sem uso de DOM, localStorage ou leitura direta do relógio do sistema, de modo que chamadas repetidas com os mesmos argumentos retornem resultados iguais e não modifiquem os argumentos recebidos.
2. WHEN uma função do Dominio depende de data, THE Dominio SHALL receber a Data_Atual como parâmetro e usar somente esse valor como referência de tempo.
3. IF uma função do Dominio que depende de data for chamada sem Data_Atual ou com Data_Atual inválida, THEN THE Dominio SHALL lançar um erro em português indicando que a Data_Atual é obrigatória e válida, sem retornar resultado parcial.
4. THE Dominio SHALL manter, no mesmo diretório de cada módulo, um arquivo de teste Vitest com nome `<nome-do-módulo>.test.js`, contendo pelo menos 1 teste para cada função exportada do módulo.
5. THE Sistema SHALL escrever código, comentários, mensagens de erro e nomes de variáveis em português.
6. THE Sistema SHALL usar JavaScript com ES Modules e nenhuma dependência nova além das já declaradas em `package.json`.
7. WHEN o primeiro teste real do Dominio (diferente de `src/domain/exemplo.test.js`) existir e passar, THE Sistema SHALL remover o arquivo `src/domain/exemplo.test.js`.

### Requirement 15: Lista de usuários de demonstração

**User Story:** Como desenvolvedora, quero uma lista fixa de usuários de demonstração, para que eu demonstre os dois perfis sem login e sem criação de usuários.

#### Acceptance Criteria

1. THE Sessao SHALL definir a Lista_de_Usuarios como uma lista fixa em código, com ao menos 2 Usuarios com Perfil Solicitante e ao menos 2 Usuarios com Perfil Atendente, incluindo "Ana" como Solicitante e "Carlos" como Atendente.
2. THE Sessao SHALL garantir que cada Usuario da Lista_de_Usuarios tenha um nome não vazio, único na lista, e um Perfil igual a uma das constantes de Perfil exportadas pelo Dominio.
3. THE Sessao SHALL expor a Lista_de_Usuarios sem permitir que a interface a altere.
4. THE Sistema SHALL manter fora desta spec o campo de nome livre, o login e a criação de usuários.
