# Estrutura e convenções
- src/domain: funções puras, sem DOM, sem localStorage, com testes ao lado (*.test.js). Funções que dependem de data recebem a data como parâmetro.
- src/services: repositórios
- src/components: funções que retornam elementos DOM
- src/pages: composição de componentes
- src/session: perfil atual

# Git
- Uma tarefa = uma branch (feat/, fix/, test/, docs/, chore/, ci/) = um PR.
- Commits em Conventional Commits, em português, imperativo, um por mudança lógica.
- Nunca commitar direto na main (exceto o commit inicial).
- Antes de cada commit, rode: npm run format && npm run lint && npm test (o CI reprova código sem formatação do Prettier).
- Não rode git add, git commit, git push nem gh pr create: a autora faz todo o Git. Pare nos pontos de commit e diga quais arquivos entram.
- Nos testes parametrizados, use listas fixas de casos (sem Math.random) e it.each em vez de laço dentro de um único it. Cada teste deve falhar se a regra que ele cobre for removida.
- Não faça merge de PRs. Pare e me avise quando o PR estiver aberto.
- Ao terminar cada etapa, lembre-me do próximo passo do fluxo (branch, commit, teste, PR).
