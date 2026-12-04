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

  // Desliga regras de estilo que conflitam com o Prettier (deve ser o último)
  prettier,
];
