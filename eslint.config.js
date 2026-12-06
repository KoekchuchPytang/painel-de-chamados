import js from '@eslint/js';
import globals from 'globals';
import prettier from 'eslint-config-prettier';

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

  // Desliga regras de estilo que conflitam com o Prettier (deve ser o último)
  prettier,
];
