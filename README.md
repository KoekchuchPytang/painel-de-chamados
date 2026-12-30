# Painel de Chamados

[![CI](https://github.com/KoekchuchPytang/painel-de-chamados/actions/workflows/ci.yml/badge.svg)](https://github.com/KoekchuchPytang/painel-de-chamados/actions/workflows/ci.yml)
[![Deploy](https://github.com/KoekchuchPytang/painel-de-chamados/actions/workflows/deploy.yml/badge.svg)](https://github.com/KoekchuchPytang/painel-de-chamados/actions/workflows/deploy.yml)

Mini help desk interno: pessoas abrem chamados e a equipe de suporte atende. Projeto de estudo e portfólio, feito com TypeScript e React.

**Site publicado:** https://koekchuchpytang.github.io/painel-de-chamados/

![Lista de chamados com filtros, busca e ordenação](docs/img/lista.png)

## O que o sistema faz

- Abrir chamados com título, descrição, categoria e prioridade, com validação dos campos.
- Listar chamados em cards, com filtros por status, categoria e prioridade, busca por texto (sem diferenciar maiúsculas e acentos) e ordenação.
- Exportar para CSV a lista exibida (com filtros, busca e ordenação aplicados).
- Ver o detalhe de um chamado e comentar.
- Assumir, avançar, reabrir e fechar chamados, de acordo com o perfil.
- Ver um resumo com a contagem de chamados por status e por prioridade.
- Receber um aviso visual em chamados parados (Aberto ou Em andamento, sem atualização há mais de 3 dias).
- Alternar entre usuários de demonstração pelo seletor "Usuário". Não há login real.

| Lista, com prioridades e status | Detalhe, com comentários e ações |
|---|---|
| ![Cards com badges de prioridade e status](docs/img/lista2.png) | ![Página de detalhe de um chamado](docs/img/detalhe.png) |

### Perfis

| Perfil | Pode |
|---|---|
| Solicitante | Abrir chamados e comentar |
| Atendente | Tudo o que o Solicitante pode, e também assumir, mudar o status, reabrir e fechar |

Usuários de demonstração: Ana e Beatriz (Solicitantes), Carlos e Diego (Atendentes).

### Regras de negócio

1. O status avança na ordem: Aberto, Em andamento, Resolvido, Fechado.
2. Exceção: um chamado Resolvido pode ser reaberto e volta para Em andamento. Um chamado Fechado nunca é reaberto.
3. Só o Atendente assume chamados, muda o status, reabre e fecha. A checagem fica no domínio, e a interface só esconde os botões.
4. Assumir um chamado Aberto o leva para Em andamento e define o responsável.
5. Não é possível resolver um chamado sem ao menos um comentário.
6. O título precisa ter ao menos 5 caracteres, sem contar os espaços das pontas. A descrição é obrigatória.
7. Ordenação padrão: prioridade mais alta primeiro e, dentro da mesma prioridade, o mais antigo primeiro. Os chamados Críticos ficam sempre no topo.
8. Um chamado é "parado" quando está Aberto ou Em andamento e a última atualização foi há mais de 3 dias. Exatamente 3 dias ainda não é parado. Resolvido e Fechado nunca são parados.

O texto completo das regras está em [`docs/plano-do-projeto.md`](docs/plano-do-projeto.md).

## Tecnologias

- [TypeScript](https://www.typescriptlang.org/) (modo strict) e [React](https://react.dev/), com [react-router](https://reactrouter.com/) para as rotas
- [Vite](https://vite.dev/) (desenvolvimento e build)
- [Vitest](https://vitest.dev/), jsdom e Testing Library (testes)
- ESLint e Prettier (qualidade e formatação)
- GitHub Actions (CI e deploy) e GitHub Pages (hospedagem)

## Como rodar

Requisitos: Node.js 22 e npm.

```bash
npm ci
npm run dev
```

Abra `http://localhost:5173/painel-de-chamados/`. O trecho final do endereço é obrigatório, porque o Vite usa esse caminho para funcionar no GitHub Pages.

## Como testar

```bash
npm test            # roda todos os testes uma vez
npm run test:watch  # refaz os testes a cada alteração
npm run lint        # verifica o código com o ESLint
npm run format      # formata com o Prettier
npm run build       # gera a versão de produção em dist/
```

O CI roda formatação, lint, testes e build em todo pull request e a cada push na `main`.

## Estrutura do projeto

```
src/
├── domain/      # regras de negócio como funções puras, com testes ao lado
├── services/    # repositório de chamados (localStorage)
├── session/     # usuário atual e usuários de demonstração
├── components/  # componentes React (.tsx)
├── pages/       # telas React: lista, novo chamado, detalhe e resumo
└── styles/      # CSS
```

## Decisões técnicas

- **Regras no domínio, separadas da interface.** Tudo o que é regra (validação, status, permissões, filtros, ordenação, comentários) está em `src/domain`, em funções puras que não tocam no DOM nem no `localStorage`. Isso permite testar as regras sem abrir um navegador, e a interface só chama essas funções.
- **Repositório com contrato.** A interface lê e grava chamados por um repositório, descrito por JSDoc em `src/services`. Hoje a implementação usa `localStorage`. Trocar por um banco, como o Supabase, exige outra implementação com as mesmas operações, sem mexer nas telas.
- **Datas como parâmetro.** As funções que dependem da data atual a recebem por parâmetro, em vez de ler o relógio do sistema. Os testes ficam previsíveis.
- **Segurança contra injeção de HTML.** O React escapa todo texto por padrão, e uma regra do ESLint proíbe `dangerouslySetInnerHTML` nos componentes e nas telas. Há testes que confirmam que um título ou comentário com `<b>` aparece como texto.
- **Rotas por hash** (`#/novo`, `#/chamado/<id>`, `#/resumo`) com o `HashRouter` do react-router, para o site funcionar no GitHub Pages sem erro 404 ao recarregar a página.
- **Domínio sem React.** `src/domain` só tem TypeScript puro, sem React nem DOM. A migração de JavaScript para TypeScript e React trocou a interface sem mudar nenhuma regra de negócio, e os testes do domínio continuaram os mesmos.

## Documentação

- [Arquitetura](docs/arquitetura.md): camadas, fluxo de dados e como trocar o `localStorage` por um banco.
- [Uso de IA](docs/uso-de-ia.md): como o Kiro foi usado e o que foi revisado, corrigido ou rejeitado.
- [Plano do projeto](docs/plano-do-projeto.md): objetivo, regras de negócio e sequência de entregas.

## Como o projeto foi construído

- Desenvolvimento guiado por specs no Kiro (`.kiro/specs`), com regras permanentes em `.kiro/steering`.
- Uma branch por tarefa, um pull request por branch, commits no padrão Conventional Commits em português e merge sem squash, para preservar o histórico.
- Issues e quadro no GitHub Projects acompanham cada entrega.

## Roadmap

As melhorias planejadas estão nas [issues abertas](https://github.com/KoekchuchPytang/painel-de-chamados/issues): autenticação real (Supabase) e exportar para CSV.

## Licença

[MIT](LICENSE)
