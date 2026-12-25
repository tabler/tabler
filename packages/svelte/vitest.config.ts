import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { playwright } from '@vitest/browser-playwright'

export default defineConfig({
  plugins: [svelte()],
  resolve: {
    // The JavaScript of core comes from its sources, the styles from `core/dist`, so the tests need a core build
    alias: [{ find: /^@tabler\/core$/, replacement: fileURLToPath(new URL('../core/js/tabler.ts', import.meta.url)) }],
  },
  test: {
    browser: {
      enabled: true,
      provider: playwright(),
      headless: true,
      instances: [{ browser: 'chromium' }],
    },
    include: ['tests/**/*.spec.ts'],
  },
})
