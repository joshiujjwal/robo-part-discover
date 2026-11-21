import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import type { Plugin } from 'vite';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'virtual-tailwind',
      resolveId(id) {
        if (id === 'virtual:tailwind.css') return '\0virtual:tailwind.css';
      },
      load(id) {
        if (id === '\0virtual:tailwind.css') {
          return '@tailwind base;\n@tailwind components;\n@tailwind utilities;';
        }
      },
    } satisfies Plugin,
  ],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
});
