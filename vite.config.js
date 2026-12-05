import { defineConfig } from 'vite';

export default defineConfig({
  base: '/',
  build: {
    outDir: 'dist',
    target: 'es2022',
    sourcemap: false,
    modulePreload: {
      // Modern browsers support modulepreload natively. Keeping the polyfill
      // out of the bundle allows a strict Content-Security-Policy on Netlify.
      polyfill: false,
    },
  },
  server: {
    port: 5173,
    open: true,
  },
  preview: {
    port: 4173,
  },
});
