import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `base: './'` permite desplegar como sitio estático en cualquier subruta (p. ej. GitHub Pages).
export default defineConfig({
  base: './',
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.js'],
    include: ['src/**/*.test.{js,jsx}'],
  },
});
