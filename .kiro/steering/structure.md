# Estrutura e convenções
- src/domain: funções puras, sem DOM, sem localStorage, com testes ao lado (*.test.ts, ou *.test.js até serem convertidos). Funções que dependem de data recebem a data como parâmetro.
- src/services: repositórios
- src/components: componentes React (.tsx); os antigos, que retornam elementos DOM, ficam até a migração terminar
- src/pages: telas React compostas por componentes
- src/session: perfil atual

# Testes na migração
- Os testes de src/domain, src/services e src/session não devem ser reescritos: só trocam a extensão para .ts quando o arquivo é convertido.
- Testes de telas e componentes React: Testing Library, um teste por comportamento (sem listas gigantes de casos). Mantenha os testes de segurança (texto com HTML aparece como texto), de permissão por perfil e de erro de leitura ou gravação.

# Git
- Uma tarefa = uma branch (feat/, fix/, test/, docs/, chore/, ci/) = um PR.
- Commits em Conventional Commits, em português, imperativo, um por mudança lógica.
- Nunca commitar direto na main (exceto o commit inicial).
- Antes de cada commit, rode: npm run format && npm run lint && npm test (o CI reprova código sem formatação do Prettier).
- Não rode git add, git commit, git push nem gh pr create: a autora faz todo o Git. Pare nos pontos de commit e diga quais arquivos entram.
- Nos testes parametrizados, use listas fixas de casos (sem Math.random) e it.each em vez de laço dentro de um único it. Cada teste deve falhar se a regra que ele cobre for removida.
- Não faça merge de PRs. Pare e me avise quando o PR estiver aberto.
- Ao terminar cada etapa, lembre-me do próximo passo do fluxo (branch, commit, teste, PR).
