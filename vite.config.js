import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import laravel from 'laravel-vite-plugin';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    laravel({
      input: ['src/main.tsx'],
      refresh: true,
    }),
    react(),
    tailwindcss(),
  ],
  server: {
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true'
      ? { ignored: ['**/*'] }
      : { ignored: ['**/storage/framework/views/**'] },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          charts: ['recharts'],
          realtime: ['laravel-echo', 'pusher-js'],
        },
      },
    },
  },
});
