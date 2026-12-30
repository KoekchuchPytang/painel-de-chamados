# Arquitetura

O Painel de Chamados é uma aplicação de página única, feita com TypeScript e React. Não há servidor: os dados ficam no `localStorage` do navegador.

## Camadas

```
interface (components, pages)  ->  domínio (domain)
        |                              ^
        v                              |
   sessão (session)  ---------->  permissões
        |
        v
   repositório (services)  ->  localStorage
```

| Pasta | Responsabilidade | Pode usar React, DOM ou localStorage? |
|---|---|---|
| `src/domain` | Regras de negócio como funções puras: validação, status, permissões, tema, comentários, filtros, ordenação, exportação CSV, resumo e chamado parado | Não |
| `src/services` | Repositório de chamados. O contrato é documentado em JSDoc, e a implementação usa `localStorage` | Só `localStorage` |
| `src/session` | Usuário atual, lista de usuários de demonstração e preferência de tema (claro/escuro) | Só `localStorage` (nome do usuário e tema) e o atributo `data-tema` do `<html>` |
| `src/components` | Componentes React (card, badges, formulário, filtros, menu) | React |
| `src/pages` | Telas React (lista, novo, detalhe, resumo). As rotas ficam em `src/main.tsx`, e o repositório, a sessão e a data atual chegam por contexto (`src/contexto.tsx`) | React |

A regra que sustenta o desenho é: o domínio não conhece a interface nem o armazenamento. Por isso as regras são testadas sem navegador.

## Fluxo de uma ação

Exemplo: o Atendente assume um chamado.

1. A página de detalhe lê o chamado pelo repositório.
2. O botão "Assumir" só aparece se `sessao.podeExecutar(Acao.ASSUMIR)` for verdadeiro, que consulta `permiteAcao` no domínio.
3. Ao clicar, a página chama `assumirChamado(chamado, usuario, dataAtual)` no domínio.
4. Se o domínio recusar, a página mostra o motivo. Se aceitar, a página grava o chamado novo com `repositorio.atualizar` e redesenha a tela.

A permissão é checada no domínio, e a interface só esconde os botões. Mesmo que alguém chame a função diretamente, ela recusa a ação.

## Repositório

O contrato (`src/services/repositorio-chamados.js`) tem quatro operações:

| Operação | O que faz |
|---|---|
| `listarTodos()` | Devolve todos os chamados |
| `buscarPorId(id)` | Devolve um chamado, ou `null` |
| `salvar(dados)` | Atribui um id único e grava |
| `atualizar(chamado)` | Substitui o chamado pelo mesmo id |

O contrato é um tipo TypeScript (`RepositorioChamados`), e os testes da implementação garantem que ela o cumpre. A implementação em `localStorage` guarda a coleção inteira em JSON sob uma única chave. Como o JSON só guarda texto, as datas são gravadas em formato ISO e convertidas de volta para `Date` na leitura.

### Como o Supabase entraria

Seria uma segunda implementação, por exemplo `repositorio-chamados-supabase.js`, com as mesmas quatro operações (que passariam a devolver `Promise`). O domínio e os componentes não mudam. As páginas, que hoje chamam o repositório de forma síncrona, passariam a esperar o resultado (`await`), e o login real substituiria o seletor de usuário em `src/session`.

## Rotas

As rotas usam o hash da URL, sem servidor: `#/` (lista), `#/novo`, `#/chamado/<id>` e `#/resumo`. Isso evita o erro 404 ao recarregar a página no GitHub Pages. Cada troca de rota destrói a página anterior, para cancelar as assinaturas que ela fez.

## Segurança contra injeção de HTML

Todo texto que vem de uma pessoa (título, descrição, comentários, nomes) entra na página como conteúdo do React, que escapa o texto por padrão. O ESLint proíbe `dangerouslySetInnerHTML` em `src/components` e `src/pages`.

## Testes

Cada módulo do domínio tem um arquivo `*.test.ts` ao lado. Os componentes e as páginas são testados com Testing Library e jsdom, com armazenamento em memória e data fixa, sem tocar o `localStorage` real. O CI roda formatação, lint, checagem de tipos, testes e build em todo pull request.
