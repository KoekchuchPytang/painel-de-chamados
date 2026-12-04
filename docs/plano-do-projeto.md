# Plano do Projeto: Painel de Chamados (versão revisada)

> Projeto de portfólio para a entrevista de estágio (terça, 08/12/2026).
> Prazo: sexta (04) a segunda (07). Ferramenta: Kiro em modo **Supervisionado**.
> Esta versão substitui o plano inicial. Mudanças principais estão na seção 9.

## 1. Objetivo

Mostrar, em um repositório público, as competências pedidas pela vaga: programação básica, uso de IA e versionamento com Git.

| Na vaga | Como o projeto mostra |
|---|---|
| Programação básica | Código pequeno, legível e revisado por mim |
| Funcionalidades e componentes visuais | Componentes reutilizáveis (card, badges, filtros, formulário) |
| Identificar e corrigir bugs | Issue de bug real, teste que reproduz e PR de correção |
| Testes e manutenção | Vitest + GitHub Actions |
| Documentação técnica | README, `docs/arquitetura.md`, specs do Kiro |
| Git e colaboração | Branches, commits convencionais, PRs, issues, quadro |
| Metodologias ágeis | GitHub Projects (To Do / Doing / Done) |
| Uso de IA | `docs/uso-de-ia.md`, preenchido durante o trabalho |

**Princípio:** projeto pequeno, bem acabado e totalmente explicável por mim.

## 2. Regras de negócio (decisões a confirmar antes da spec)

Perfis, sem login real: **Solicitante** (abre chamados, comenta) e **Atendente** (assume, muda status, comenta).

Campos: título (obrigatório, mínimo 5 caracteres após `trim`), descrição (obrigatória), categoria (Hardware, Software, Rede, Acesso, Outros), prioridade (Baixa, Média, Alta, Crítica), status, solicitante, responsável, datas de criação e atualização, comentários (lista, presente no modelo desde o início).

Regras:

1. O status avança na ordem: Aberto → Em andamento → Resolvido → Fechado.
2. **Exceção explícita à regra 1:** Resolvido pode ser reaberto (volta a Em andamento). Fechado nunca reabre.
3. Só o Atendente assume chamados e muda status. **Essa checagem fica em `domain/`** (a função recebe o perfil), não só na interface.
4. Assumir um chamado Aberto o leva a Em andamento e define o responsável.
5. Só o Atendente fecha um chamado (Resolvido → Fechado).
6. Ordenação padrão: prioridade mais alta primeiro (Crítica, Alta, Média, Baixa) e, dentro da mesma prioridade, o mais antigo primeiro. Chamados Críticos ficam sempre no topo, mesmo quando o atendente escolhe outra ordenação. A opção "mais recente primeiro" inverte só a ordem por data, dentro de cada prioridade.
7. Chamado em Aberto ou Em andamento sem atualização há mais de 3 dias é "parado". Resolvido e Fechado nunca são parados. Funções que dependem de data recebem a data atual como parâmetro, para o teste não depender do relógio.
8. Não é possível resolver um chamado sem ao menos um comentário.

Telas: lista (cards, filtros, busca, ordenação), novo chamado, detalhe, resumo.

Escopo em camadas:
- **MVP:** criar, listar, filtrar, ver detalhe, mudar status (regras 1 a 6).
- **Desejável:** comentários (regra 8), resumo, alerta de parado (regra 7).
- **Roadmap (issues):** autenticação (Supabase), modo escuro, exportar CSV, TypeScript, React.

## 3. Stack e arquitetura

| Camada | Escolha |
|---|---|
| Linguagem | JavaScript (ES Modules) |
| Interface | HTML + CSS + JS, componentes como funções que retornam elementos DOM |
| Build/dev | Vite (`base: '/painel-de-chamados/'` para o Pages) |
| Rotas | Hash (`#/novo`, `#/chamado/12`) |
| Persistência | localStorage atrás de um repositório. O contrato é documentado com JSDoc, já que JS não tem interfaces |
| Testes | Vitest (+ jsdom para componentes) |
| Qualidade | ESLint + Prettier |
| CI/CD | GitHub Actions, deploy no GitHub Pages |

```
painel-de-chamados/
├── .github/ (workflows, ISSUE_TEMPLATE, pull_request_template.md)
├── .kiro/ (steering, specs)
├── docs/ (plano-do-projeto.md, arquitetura.md, uso-de-ia.md)
├── src/
│   ├── domain/      # regras puras + testes
│   ├── services/    # repositório
│   ├── components/
│   ├── pages/
│   ├── session/
│   └── main.js
├── index.html, package.json, README.md
```

Decisão central: regras de negócio em `domain/` como funções puras, sem DOM e sem localStorage.

## 4. Convenções de Git

| Item | Decisão |
|---|---|
| Fluxo | Só o commit inicial vai direto na `main`. O resto entra por branch + PR |
| Branches | `feat/`, `fix/`, `test/`, `docs/`, `chore/`, `ci/` + nome curto |
| Commits | Conventional Commits em português, imperativo: `feat: adiciona filtro por status` |
| Tamanho | Um commit = uma mudança lógica |
| Merge | Merge commit ou rebase. **Squash desativado** nas configurações do repositório |
| Ruleset da `main` | Exigir PR e CI verde (0 aprovações). Criado depois do CI existir |
| PRs | Template: o que mudou, como testar, `Closes #N` |

Tipos: `feat`, `fix`, `test`, `docs`, `chore`, `ci`, `refactor`, `style`.

## 5. Preparação do repositório

- [x] Repositório público criado (README, `.gitignore`, licença MIT)
- [ ] Autenticar o GitHub CLI: o `gh` está instalado (v2.46.0), mas o token salvo está inválido. Rode `gh auth login -h github.com`
- [ ] Desativar squash merge em Settings → General → Pull Requests
- [ ] Criar labels: `feature`, `bug`, `docs`, `chore`, `ci`, `test`
- [ ] Criar o quadro no GitHub Projects (To Do / Doing / Done)
- [ ] Criar uma issue por PR da seção 7 (por script `gh`)
- [ ] Ativar GitHub Pages (Source: GitHub Actions)
- [ ] Ruleset da `main`: só depois do PR 3 (CI)

## 6. Fluxo de trabalho com o Kiro (supervisionado)

Cada PR segue o mesmo ciclo, e eu **lembro você de cada etapa**:

1. Issue existe e está em "Doing" no quadro.
2. Criar a branch (`git switch -c tipo/nome`).
3. Kiro propõe as mudanças. Você revisa cada trecho, aceita ou rejeita. Anote em `docs/uso-de-ia.md` o que você mudou ou recusou.
4. Rodar `npm run lint && npm test` (quando existirem).
5. Commit pequeno e convencional, um por mudança lógica.
6. Push e abrir o PR (`gh pr create`) com `Closes #N`.
7. Esperar o CI ficar verde, mergear (por você) e atualizar a `main` local.

Specs: três specs pequenas em vez de uma grande, cada uma com `tasks.md` mapeado para commits/PRs:
- **Spec A, domínio e dados:** modelo, validações, status, repositório, sessão (PRs 4 a 7).
- **Spec B, interface:** lista, formulário, filtros, detalhe (PRs 8 a 11).
- **Spec C, desejáveis:** comentários, resumo, alerta de parado (PRs 12 a 14).

## 7. Sequência de PRs

### Fundação

| # | Branch | Commits |
|---|---|---|
| 1 | `chore/setup-projeto` | `chore: inicializa projeto com Vite` · `chore: cria estrutura de pastas` |
| 2 | `chore/qualidade-testes` | `chore: configura ESLint e Prettier` · `chore: adiciona scripts lint e format` · `test: configura Vitest com teste de exemplo` |
| 3 | `ci/pipeline` | `ci: adiciona workflow de lint, testes e build` (depois: ruleset da `main`) |

### Domínio e dados (Spec A)

| # | Branch | Commits |
|---|---|---|
| 4 | `feat/dominio-chamado` | `feat: define modelo e criação de chamado` · `feat: valida título e descrição` · `test: cobre validações de chamado` |
| 5 | `feat/regras-status` | `feat: implementa transições de status` · `feat: restringe mudanças ao atendente` · `feat: permite reabrir chamado resolvido` · `test: cobre transições e permissões` |
| 6 | `feat/repositorio` | `feat: documenta contrato do repositório` · `feat: implementa repositório em localStorage` · `test: cobre repositório` |
| 7 | `feat/sessao-perfil` | `feat: adiciona seletor de perfil` · `feat: exibe ações conforme o perfil` |

### Interface (Spec B)

| # | Branch | Commits |
|---|---|---|
| 8 | `feat/lista-chamados` | `feat: cria componente de card` · `feat: cria badges de status e prioridade` · `feat: renderiza lista` |
| 9 | `feat/novo-chamado` | `feat: adiciona formulário` · `feat: exibe erros de validação` |
| 10 | `feat/filtros-ordenacao` | `feat: filtra por status, categoria e prioridade` · `feat: adiciona busca por texto` · `feat: ordena críticos no topo` · `test: cobre filtros combinados` |
| 11 | `feat/detalhe-chamado` | `feat: cria página de detalhe` · `feat: adiciona ações de status` |

### Desejáveis (Spec C)

| # | Branch | Conteúdo |
|---|---|---|
| 12 | `feat/comentarios` | Comentários + regra 8, com testes |
| 13 | `feat/resumo` | Contadores por status e prioridade |
| 14 | `feat/alerta-parado` | Alerta visual (regra 7), com testes |

### Entrega

| # | Branch | Conteúdo |
|---|---|---|
| 15 | `fix/<nome-do-bug>` | Bug real, teste que reproduz, correção |
| 16 | `ci/deploy-pages` | Deploy automático no Pages |
| 17 | `docs/readme-final` | README, prints, `arquitetura.md`, `uso-de-ia.md` |

Se o tempo apertar, os PRs 12 a 14 viram issues de roadmap. O MVP continua completo.

## 8. Cronograma

**Sexta (04):** preparação do repositório, steering, Spec A, PRs 1 a 5. Meta: CI verde e regras de status testadas.

**Sábado (05):** PRs 6 a 11 (Spec B). Teste manual como usuário; cada bug real vira issue. Meta: MVP no navegador.

**Domingo (06):** PRs 12 a 14 se der tempo, PR 15 (bug real; se nada aparecer, 1 hora tentando quebrar o app), PR 16. Meta: publicado.

**Segunda (07):** PR 17, revisar histórico e quadro, ensaiar a apresentação. Nada novo depois do almoço.

Se a sexta atrasar, o PR 7 e o PR 8 deslizam para sábado sem prejuízo.

## 9. O que mudou em relação ao plano inicial

- Fundação reduzida de 4 para 3 PRs (lint e Vitest juntos).
- Regras de negócio completadas: reabertura como exceção, quem fecha, parado só em chamados ativos, relógio injetável, permissão checada no domínio.
- Comentários entram no modelo desde o PR 4.
- Três specs menores no lugar de uma.
- Squash desativado no repositório.
- Contrato do repositório via JSDoc.
- `uso-de-ia.md` alimentado durante o trabalho.
- Pré-requisito: `gh auth login` (token atual inválido).

## 10. Pipeline de CI

`.github/workflows/ci.yml`, em `pull_request` e `push` na `main`: checkout, setup-node (Node 22, cache npm), `npm ci`, `npm run lint`, `npm test`, `npm run build`. Colocar o selo no topo do README. O deploy (PR 16) usa as actions oficiais do Pages; conferir as versões atuais na documentação.

## 11. Bug da vaga

- Não plantar bugs. Registrar apenas bugs reais como issue.
- No PR do fix: teste falhando primeiro, depois a correção.
- Candidatos: filtros combinados, críticos no topo, título com espaços, estado após recarregar.
- Se nada aparecer, um caso de borda real encontrado na revisão serve, desde que seja verdadeiro.

## 12. Preparação para a entrevista

- [ ] Por que separei `domain/` da interface
- [ ] Por que usei um repositório e como o Supabase entraria
- [ ] Como funciona cada regra de status e onde estão os testes
- [ ] O bug que encontrei, como reproduzi e como corrigi
- [ ] Como usei o Kiro e o que revisei ou rejeitei
- [ ] O que faria com mais tempo
- [ ] Explicar um trecho qualquer do código

Ter aberto: deploy, repositório, quadro e um PR com seus commits.

## 13. Checklist final

- [ ] Repositório público com descrição e topics
- [ ] README com selo do CI, print, link do deploy, como rodar e testar, decisões técnicas
- [ ] CI verde na `main` e deploy funcionando
- [ ] Histórico no padrão convencional
- [ ] Pelo menos 1 bug corrigido via PR com issue
- [ ] Issues de roadmap abertas
- [ ] `docs/uso-de-ia.md` preenchido
- [ ] Nenhum segredo ou `.env` commitado
- [ ] Link do repositório no currículo (até 28/12)

## Apêndice: steering files (`.kiro/steering/`)

**`product.md`**
```markdown
# Produto
Painel de Chamados: mini help desk interno para estudo e portfólio.
Perfis: Solicitante e Atendente (seletor de perfil, sem login real no MVP).
As regras de negócio estão em docs/plano-do-projeto.md (seção 2) e nas specs em .kiro/specs. Devem viver em src/domain.
```

**`tech.md`**
```markdown
# Stack
- JavaScript com ES Modules (sem TypeScript, sem React, sem frameworks de UI)
- Vite, Vitest, ESLint, Prettier
- Persistência: localStorage, SEMPRE acessado via src/services (contrato de repositório documentado com JSDoc)
- Não adicione dependências sem justificar e pedir confirmação.
- Código simples e comentado, pois o autor precisa explicá-lo em entrevista. Prefira clareza a esperteza.
- Código e comentários em português; nomes de variáveis em português.
```

**`structure.md`**
```markdown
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
- Antes de cada commit, se os scripts existirem, rode: npm run lint && npm test
- Não faça merge de PRs. Pare e me avise quando o PR estiver aberto.
- Ao terminar cada etapa, lembre-me do próximo passo do fluxo (branch, commit, teste, PR).
```
