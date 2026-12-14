import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2020',
    rollupOptions: {
      output: {
        manualChunks: {
          mermaid: ['mermaid'],
          markdown: ['react-markdown', 'remark-gfm'],
          router: ['react-router-dom'],
        },
      },
    },
  },
});
