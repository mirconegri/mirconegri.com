import { defineConfig } from "vite";

// The host serves the repository root, so the bundle lands in js/app.js
// and index.html loads it directly as a module.
export default defineConfig({
  root: ".",
  build: {
    outDir: "js",
    emptyOutDir: true,
    target: "es2023",
    sourcemap: false,
    lib: {
      entry: "src/main.ts",
      formats: ["es"],
      fileName: () => "app.js",
    },
    rollupOptions: {
      output: { inlineDynamicImports: true },
    },
  },
});
