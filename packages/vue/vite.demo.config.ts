import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// The styles come from `@tabler/core/dist`, so the demo needs a core build. The JavaScript of both packages is read from the sources.
export default defineConfig({
  plugins: [vue()],
  server: { port: 3031 },
  resolve: {
    alias: [
      { find: /^@tabler\/vue$/, replacement: fileURLToPath(new URL('./src/index.ts', import.meta.url)) },
      { find: /^@tabler\/core$/, replacement: fileURLToPath(new URL('../core/js/tabler.ts', import.meta.url)) },
    ],
  },
})
