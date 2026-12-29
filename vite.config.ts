import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  root: 'src',
  publicDir: '../public',
  // Small files are not embedded, because the rules in public/_headers do not allow it.
  build: { outDir: '../dist', emptyOutDir: true, assetsInlineLimit: 0 },
  plugins: [react(), tailwindcss()],
});
