import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, './src') },
  },
  // PGlite (in-browser PostgreSQL for SQL challenges) loads its .wasm and .data files with
  // new URL(..., import.meta.url); pre-bundling would break those paths, so Vite serves it as is.
  optimizeDeps: { exclude: ['@electric-sql/pglite'] },
  // The SQL worker imports PGlite, which splits into chunks: only ES module workers support that.
  worker: { format: 'es' },
  build: {
    // The shared vendor chunk (React, Router, React Query, Radix) is ~500 kB; layouts, pages and the mentor
    // chat are split lazily, so the landing page doesn't download the app.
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
