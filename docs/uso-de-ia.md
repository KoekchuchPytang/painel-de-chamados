# Uso de IA no projeto

## Ferramentas e forma de trabalho

- **Kiro** (modo supervisionado) para escrever especificações e código. Eu revisava as mudanças antes de aceitar.
- **Claude** para montar o plano inicial do projeto (`docs/plano-do-projeto.md`).
- **Fluxo:** specs com requisitos, design e tarefas (`.kiro/specs`), regras permanentes em `.kiro/steering`, uma branch e um pull request por tarefa. Quem fez todo o Git (branches, commits, push, PRs e merges) fui eu. A IA escrevia o código e eu decidia o que entrava em cada commit.

## O que a IA fez

- Rascunho do plano, das specs e da maior parte do código e dos testes.
- Revisões de código: depois de cada bloco, a IA conferiu se os requisitos estavam cobertos e rodou os testes.
- Documentos: README e `docs/arquitetura.md` foram redigidos com ajuda da IA e revisados por mim.

## O que eu decidi

- **Regras de negócio.** Revisei o plano e resolvi os pontos ambíguos:
  - só o Atendente fecha um chamado;
  - a ordenação padrão mostra prioridade mais alta primeiro e, dentro dela, o mais antigo primeiro, com os Críticos sempre no topo;
  - os usuários são uma lista fixa de demonstração, sem campo de nome livre. O nome livre fica para quando houver login.
- **Escopo.** Reduzi a fundação de 4 para 3 pull requests e dividi a especificação em partes menores, para poder revisar cada uma com atenção.
- **Estrutura.** Mantive a sessão em `src/session` e ajustei o `tech.md`, em vez de mover tudo para `src/services`, porque o perfil é estado da interface e os dados dos chamados são outra coisa.
- **Custo.** Quando o consumo de créditos ficou alto, passei a fazer os últimos pull requests (comentários, resumo e alerta de parado) em sessões curtas, sem especificação formal.

## O que revisei, corrigi ou rejeitei

Cada item abaixo foi encontrado na revisão e corrigido antes do merge.

| Pull request | O que encontrei | O que foi feito |
|---|---|---|
| Modelo do chamado (PR 4) | `criarChamado` gravava o solicitante com espaços nas pontas, ao contrário do design. O teste correspondente passava sem provar nada, porque nenhum caso tinha espaços. | Escrevi o teste que falhava, depois apliquei o `trim`. Commit `fix: aplica trim ao solicitante ao criar chamado` |
| Regras de status (PR 5) | O responsável era gravado sem `trim`, o mesmo erro do solicitante. A sessão que escrevia o código percebeu e perguntou. | Aprovei o ajuste no design e no código, com um teste que falha se o `trim` sair |
| Formatação | Em três pull requests (4, 5 e 7) o código saiu sem a formatação do Prettier. Lint e testes passavam, mas o CI reprovaria. | Rodei o Prettier num commit próprio (`style:`) e passei a exigir `npm run format` antes de cada commit no steering |
| Sessão (PR 7) | Nenhum teste exigia que escolher o usuário já ativo **não** notificasse os ouvintes. | Adicionei o teste |
| Lista (PR 8) | O teste de erro de leitura só conferia que existia um alerta, sem checar o texto. Uma mensagem vazia passaria. | Passou a conferir o texto |
| Commits | Em uma tarefa, a sessão criou o commit sozinha, apesar do aviso de que o Git é meu. O resultado estava correto, mas fui conferir o histórico depois. | Reforcei a regra no steering e conferi o `git log` a cada parada |

### Como verifiquei os testes

Depois de cada bloco, quebrei uma regra de propósito (por exemplo, removi o `trim`, a regra de comentário obrigatório ou a conversão de datas) e rodei os testes. Um teste só vale se falhar quando a regra some. Em quase todos os casos os testes detectaram a quebra, e os pontos que escaparam viraram os itens da tabela acima.

## Problemas com as ferramentas

- **Estado das tarefas do Kiro.** Algumas sessões perderam o acesso às ferramentas de marcar tarefas (`taskUpdate`) e recusaram continuar. Contornei abrindo a execução pelo `tasks.md` e, depois, passando a usar sessões normais para os últimos pull requests.
- **GitHub CLI antigo.** A versão instalada do `gh` (2.46) falha com `--project` e com `gh pr edit` por usar uma API descontinuada. Contornei criando a issue primeiro e depois adicionando ao quadro, e editando o PR pela API (`gh api`).
- **Pages.** O primeiro deploy falhou porque o GitHub Pages não estava ativado com a fonte "GitHub Actions". O erro da própria mensagem apontava a causa.

## Migração para TypeScript e React

Depois da entrega inicial, migrei o projeto de JavaScript para TypeScript (modo strict) e React, em cinco pull requests pequenos, sem specs formais e sem mudar nenhuma regra de negócio.

- **Ordem.** Primeiro as ferramentas (TypeScript e depois React), depois o domínio, os serviços e a sessão, e por último a interface, em duas partes. Entre as partes, uma ponte temporária montava as telas antigas dentro do React, então o app funcionou em todas as etapas.
- **Histórico.** Renomeei os arquivos para `.ts` num commit separado dos tipos, para o Git preservar o histórico de cada arquivo.
- **Testes.** Os testes do domínio, dos serviços e da sessão foram reaproveitados, só com a extensão trocada e o número de testes conferido (2841 antes e depois). Os testes das telas foram reescritos com Testing Library, um por comportamento, em vez de listas enormes de casos. Cada comportamento do teste antigo foi mapeado para um teste novo.
- **Verificação.** Repeti a técnica de quebrar regras de propósito nos componentes novos (permissão por perfil, gravação no repositório, foco e `aria-invalid` no formulário, formulário de comentário em chamado Fechado). Todas as quebras fizeram testes falharem.
- **Git pela IA.** Nessa fase liberei o Git para as sessões (branches, commits, push e abertura de PR). O merge continuou sendo meu.
- **Erro meu.** Em um PR fiz o merge antes de commitar o trabalho da sessão. Nada se perdeu, porque as mudanças continuavam na pasta, e abri um novo PR com o restante.

## Modo escuro
Issue #39, feita numa sessão curta, sem spec formal.
- **O que a IA fez.** Separou a regra do tema (função pura em `src/domain/tema.ts`) da leitura e gravação no `localStorage` e do atributo `data-tema` no `<html>` (`src/session/tema.ts`). Definiu as cores do tema escuro nos mesmos tokens e criou o botão na casca, com `aria-pressed`.
- **Contraste.** Pedi a conferência dos badges nos dois temas. A IA calculou as razões com a fórmula da WCAG e transformou o cálculo em teste, que lê o `tokens.css`. Todos os pares passaram de 4,5:1 sem mudar os badges do tema claro.
- **Verificação.** Quebrei regras de propósito (não gravar a escolha, ignorar o sistema, não aplicar `data-tema`, trocar uma cor por outra de pouco contraste) e os testes reclamaram.
- **Efeito colateral.** O botão novo no cabeçalho fez dois testes antigos falharem, porque eles afirmavam que a página inteira não tinha botões. Ajustei os testes para olhar só a área principal.

## Exportar para CSV
Issue #40, feita numa sessão curta, sem spec formal.
- **O que a IA fez.** Criou a geração do CSV como função pura em `src/domain/gerar-csv.ts` (escape de vírgula, aspas e quebra de linha, linhas separadas por `\r\n`) e o botão "Exportar CSV" na lista, que baixa exatamente os chamados exibidos. O download (Blob e link temporário) ficou num helper em `src/components`, com BOM UTF-8 para o Excel mostrar os acentos.
- **Segurança.** Pedi proteção contra injeção de fórmulas: textos que começam com `=`, `+`, `-`, `@`, tab ou `\r` (mesmo depois de espaços) ganham um apóstrofo, antes do escape das aspas.
- **Verificação.** Quebrei regras de propósito (não dobrar aspas, desligar a proteção, tirar o tab ou os espaços da checagem, inverter a ordem proteção/escape, inverter as linhas, tirar o BOM, o `disabled` e a revogação da URL, exportar a lista sem filtro) e os testes reclamaram em todas.
- **Correção no teste.** O primeiro teste do BOM falhou porque `Blob.text()` descarta o BOM ao decodificar. Passei a conferir os bytes.
## O que aprendi

- **Prática com Git e GitHub.** Pude praticar o que aprendi sobre Git, GitHub e Actions, e publiquei pela primeira vez um projeto no GitHub Pages.
- **Desenvolvimento guiado por specs.** Foi o meu primeiro projeto assim. Entendi na prática o que são specs e steering files, e como o steering mantém a IA seguindo as mesmas regras entre sessões.
- **Testes deram segurança.** A experiência foi mais segura do que a dos meus projetos anteriores. Os testes criados a cada funcionalidade fizeram quase todos os erros aparecerem antes do merge. Mesmo assim, a revisão ainda achou problemas que os testes não pegavam (veja a tabela acima), porque os testes também são gerados e podem não provar a regra que dizem provar. Por isso quebrei regras de propósito para conferir se os testes falhavam.
- **Custo das specs.** Delegar à IA arquivos longos como `requirements.md`, `design.md` e `tasks.md` gastou muitos créditos. O consumo cresceu principalmente na sessão de spec com a opção "Run all tasks", nas conversas longas e nos muitos arquivos de teste criados. Com mais tempo, eu reduziria o tamanho desses documentos, sem deixá-los vagos.
- **Quando usar spec.** As últimas partes (comentários, resumo, alerta de parado e o deploy), feitas em conversa comum e com prompts curtos, tiveram qualidade boa. Vale decidir caso a caso: spec e testes extensos para regras de negócio e segurança, e um caminho mais simples para o que é pequeno e de baixo risco.
