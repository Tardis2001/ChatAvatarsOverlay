import { defineConfig } from 'vite';

export default defineConfig({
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
});
