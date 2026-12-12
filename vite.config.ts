import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));

// The host serves this repository root directly, so the build emits one flat
// bundle into js/ instead of a hashed dist/ tree.
export default defineConfig({
  root,
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
  build: {
    outDir: 'js',
    emptyOutDir: true,
    target: 'es2023',
    sourcemap: false,
    lib: {
      entry: fileURLToPath(new URL('./src/main.ts', import.meta.url)),
      formats: ['es'],
      fileName: () => 'app.js',
    },
  },
});
