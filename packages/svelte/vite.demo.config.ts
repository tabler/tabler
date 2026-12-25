import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'

// The styles come from `@tabler/core/dist`, so the demo needs a core build. The JavaScript of both packages is read from the sources.
export default defineConfig({
  plugins: [svelte()],
  server: { port: 3032 },
  resolve: {
    alias: [
      { find: /^@tabler\/svelte$/, replacement: fileURLToPath(new URL('./src/index.ts', import.meta.url)) },
      { find: /^@tabler\/core$/, replacement: fileURLToPath(new URL('../core/js/tabler.ts', import.meta.url)) },
    ],
  },
})
