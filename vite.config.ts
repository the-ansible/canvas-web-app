import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  base: process.env.VITE_BASE_PATH || '/',
  server: {
    port: 5174,
    allowedHosts: true,
    proxy: {
      [`${process.env.VITE_BASE_PATH || '/'}api`]: {
        target: 'http://localhost:3001',
        changeOrigin: true,
        rewrite: (path: string) => path.replace(new RegExp(`^${process.env.VITE_BASE_PATH || '/'}`), '/'),
      },
      [`${process.env.VITE_BASE_PATH || '/'}ws`]: {
        target: 'ws://localhost:3001',
        ws: true,
        rewrite: (path: string) => path.replace(new RegExp(`^${process.env.VITE_BASE_PATH || '/'}`), '/'),
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
  },
});
