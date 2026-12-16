import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, './src') },
  },
  build: {
    // The shared vendor chunk (React, Router, React Query, Radix, the track layout) is ~590 kB; pages and the
    // mentor chat are split lazily.
    chunkSizeWarningLimit: 600,
  },
  test: {
    // Unit tests sit next to the code they test (*.test.js / *.test.jsx); jsdom provides the DOM.
    environment: 'jsdom',
    include: ['src/**/*.test.{js,jsx}'],
  },
  server: {
    port: 5173,
    // Requests to /api go to FastAPI, so the frontend can call relative URLs.
    // API_PROXY_TARGET is set by Docker Compose (http://backend:8000); outside Docker it defaults to :8000.
    proxy: {
      '/api': process.env.API_PROXY_TARGET ?? 'http://localhost:8000',
    },
  },
});
