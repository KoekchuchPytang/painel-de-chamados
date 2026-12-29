# Stack
- Em migração: de JavaScript com ES Modules para TypeScript (modo strict) e React. Durante a migração, arquivos .js e .ts convivem (allowJs).
- Destino: TypeScript strict, React com react-router (HashRouter, rotas por hash para funcionar no GitHub Pages), Vite, Vitest, Testing Library, ESLint e Prettier.
- src/domain não muda de comportamento na migração: só ganha tipos. Continua sem React, sem DOM e sem localStorage.
- Persistência: os dados dos chamados ficam em localStorage, SEMPRE acessados via src/services (contrato de repositório tipado). A sessão (src/session) guarda só o perfil atual.
- Não adicione dependências sem justificar e pedir confirmação. Já aprovadas para a migração: typescript, typescript-eslint, react, react-dom, react-router, @vitejs/plugin-react, @testing-library/react, @testing-library/user-event, @types/react, @types/react-dom.
- Código simples e comentado, pois a autora precisa explicá-lo em entrevista. Prefira clareza a esperteza.
- Código e comentários em português; nomes de variáveis em português.
- Texto vindo de pessoas nunca entra por dangerouslySetInnerHTML (o React já escapa o texto por padrão).
