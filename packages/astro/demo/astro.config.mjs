// A small site that uses the package the way a project does: only through its public imports.
// `pnpm run test:demo` builds it and checks the result.
import { defineConfig } from 'astro/config'

export default defineConfig({
  srcDir: '.',
  server: { port: 3040 },
  devToolbar: { enabled: false },
})
