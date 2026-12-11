import { defineConfig } from 'vite';

export default defineConfig(({ command }) => ({
  // No build (GitHub Pages), os arquivos ficam em /ChatAvatarsOverlay/;
  // no dev server continuam na raiz (localhost:5173/).
  base: command === 'build' ? '/ChatAvatarsOverlay/' : '/',
  server: {
    port: 5173,
    host: true,
    open: false
  },
  build: {
    outDir: 'dist',
    // Phaser é grande por natureza; evita o aviso de chunk
    chunkSizeWarningLimit: 2000
  }
}));
