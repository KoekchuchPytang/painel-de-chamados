import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// "base" é o caminho do site no GitHub Pages: https://<usuario>.github.io/painel-de-chamados/
// O plugin do React permite usar arquivos .tsx (JSX) no projeto.
export default defineConfig({
  base: '/painel-de-chamados/',
  plugins: [react()],
});
