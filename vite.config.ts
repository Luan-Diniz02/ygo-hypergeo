import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (
            id.includes('/react/') ||
            id.includes('/react-dom/') ||
            id.includes('/scheduler/') ||
            id.includes('/zustand/') ||
            id.includes('\\react\\') ||
            id.includes('\\react-dom\\') ||
            id.includes('\\scheduler\\') ||
            id.includes('\\zustand\\')
          ) {
            return 'vendor-react';
          }
          if (
            id.includes('/recharts/') ||
            id.includes('/d3-') ||
            id.includes('/victory-vendor/') ||
            id.includes('\\recharts\\') ||
            id.includes('\\d3-') ||
            id.includes('\\victory-vendor\\')
          ) {
            return 'vendor-charts';
          }
          if (id.includes('/dexie/') || id.includes('\\dexie\\')) {
            return 'vendor-db';
          }
          if (id.includes('/lucide-react/') || id.includes('\\lucide-react\\')) {
            return 'vendor-icons';
          }
        },
      },
    },
  },
});
