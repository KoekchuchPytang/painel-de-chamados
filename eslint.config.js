import js from '@eslint/js';
import globals from 'globals';
import prettier from 'eslint-config-prettier';
import tseslint from 'typescript-eslint';

export default [
  // Pastas que o ESLint não deve analisar
  { ignores: ['dist/', 'node_modules/'] },

  // Regras recomendadas do ESLint
  js.configs.recommended,

  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      // O código roda no navegador (document, window, localStorage...)
      globals: globals.browser,
    },
  },

  // Proíbe HTML em texto nas camadas de interface (evita injeção de HTML/XSS).
  // Os testes ficam de fora, pois podem inspecionar o HTML gerado.
  {
    files: ['src/components/**/*.js', 'src/pages/**/*.js', 'src/main.js'],
    ignores: ['**/*.test.js'],
    rules: {
      'no-restricted-properties': [
        'error',
        ...['innerHTML', 'outerHTML', 'insertAdjacentHTML'].map((property) => ({
          property,
          message: 'Use textContent ou criarElemento.',
        })),
      ],
    },
  },

  // TypeScript: configuração recomendada (sem regras que exigem informação de tipos),
  // aplicada só aos arquivos .ts e .tsx
  ...tseslint.configs.recommended.map((config) => ({
    ...config,
    files: ['**/*.ts', '**/*.tsx'],
  })),

  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      globals: globals.browser,
    },
  },

  // Proíbe dangerouslySetInnerHTML nos componentes e telas React
  // (texto vindo de pessoas deve ser escapado pelo React).
  // Os testes ficam de fora, como na regra de innerHTML acima.
  {
    files: ['src/components/**/*.tsx', 'src/pages/**/*.tsx', 'src/main.tsx'],
    ignores: ['**/*.test.tsx'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message:
            'Não use dangerouslySetInnerHTML: o React já escapa o texto.',
        },
      ],
    },
  },

  // Desliga regras de estilo que conflitam com o Prettier (deve ser o último)
  prettier,
];
