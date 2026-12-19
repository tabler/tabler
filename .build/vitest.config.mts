import { defineConfig } from 'vitest/config'

// Tests of the build and gate logic in this directory. Node environment, no
// network: the modules under test take directories and file names.
export default defineConfig({
  test: {
    root: import.meta.dirname,
    include: ['tests/**/*.test.ts'],
  },
})
