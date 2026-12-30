# Stack
- TypeScript (modo strict) e React, com react-router (HashRouter, rotas por hash para funcionar no GitHub Pages).
- Vite, Vitest, Testing Library, ESLint e Prettier.
- src/domain é TypeScript puro: sem React, sem DOM e sem localStorage.
- Persistência: os dados dos chamados ficam em localStorage, SEMPRE acessados via src/services (contrato de repositório tipado). A sessão (src/session) guarda só o perfil atual.
- Não adicione dependências sem justificar e pedir confirmação.
- Código simples e comentado, pois a autora precisa explicá-lo em entrevista. Prefira clareza a esperteza.
- Código e comentários em português; nomes de variáveis em português.
- Texto vindo de pessoas nunca entra por dangerouslySetInnerHTML (o React já escapa o texto por padrão).
