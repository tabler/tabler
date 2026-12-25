import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

export default defineConfig({
  publicDir: false,
  build: {
    lib: {
      entry: fileURLToPath(new URL('./src/index.ts', import.meta.url)),
      formats: ['es'],
      fileName: 'index',
    },
    minify: false,
    sourcemap: true,
    target: 'es2022',
    rollupOptions: {
      external: [/^react($|\/)/, /^react-dom($|\/)/, '@tabler/core'],
      // A bundler drops the directives of single modules, so the bundle gets one for the server components of Next.js
      output: { banner: "'use client'" },
    },
  },
})
