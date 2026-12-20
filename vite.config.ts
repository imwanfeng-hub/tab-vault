import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Relative base is required so Chrome/Edge Extension (chrome-extension://) loads assets from dist/
  base: './',
  server: {
    port: 5176,
    strictPort: false,
  },
  preview: {
    port: 5176,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: undefined,
      },
    },
  },
});
