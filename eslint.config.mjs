import { fileURLToPath } from 'node:url'
import { includeIgnoreFile } from '@eslint/compat'
import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import astro from 'eslint-plugin-astro'
import svelte from 'eslint-plugin-svelte'
import vue from 'eslint-plugin-vue'
import globals from 'globals'

// Same files Prettier formats, linted with type information
const SCRIPTS = [
  'packages/core/js/**/*.{js,ts}',
  'packages/core/.build/**/*.{ts,mts,mjs}',
  'packages/astro/src/**/*.ts',
  'packages/react/{src,tests,demo}/**/*.{ts,tsx}',
  'packages/{vue,svelte}/{src,tests,demo}/**/*.ts',
  '.build/**/*.{ts,mts}',
  'screenshots/.build/**/*.ts',
  '{preview,docs,screenshots}/**/*.{mjs,mts,ts}',
  'shared/**/*.{js,mjs,mts,ts}',
]
// Config files and SCSS tests that no tsconfig includes, linted without type information
const TOOLING = ['*.{js,mjs,cjs}', '.changeset/*.cjs', 'packages/core/*.{mjs,mts}', 'packages/astro/*.mts', 'packages/astro/{demo,.build}/*.mjs', 'packages/{react,vue,svelte}/*.{ts,js}', 'packages/{react,vue,svelte}/.build/*.mjs', 'packages/core/scss/tests/**/*.mjs']
const ASTRO = ['{preview,docs,screenshots,shared,packages/astro}/**/*.astro']
const VUE = ['packages/vue/**/*.vue']
const SVELTE = ['packages/svelte/**/*.svelte']
// The `<script>` blocks of Astro files, which the Astro processor hands over as virtual files
const ASTRO_SCRIPTS = ['**/*.astro/*.js', '**/*.astro/*.ts']

// Dot directories are skipped by the `**/*` include of the package tsconfigs; `.build/tsconfig.json` covers them
const BUILD_SCRIPTS = ['.build/**', 'packages/core/.build/**', 'screenshots/.build/**']

const unsafeRulesOff = {
  '@typescript-eslint/no-unsafe-assignment': 'off',
  '@typescript-eslint/no-unsafe-member-access': 'off',
  '@typescript-eslint/no-unsafe-argument': 'off',
  '@typescript-eslint/no-unsafe-call': 'off',
  '@typescript-eslint/no-unsafe-return': 'off',
}

export default tseslint.config(
  includeIgnoreFile(fileURLToPath(new URL('.gitignore', import.meta.url))),
  {
    ignores: ['.claude/**', '.cursor/**'],
  },
  {
    files: [...SCRIPTS, ...TOOLING, ...ASTRO, ...VUE, ...SVELTE, ...ASTRO_SCRIPTS],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  },
  {
    files: SCRIPTS,
    ignores: ASTRO_SCRIPTS,
    extends: [js.configs.recommended, ...tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: { allowDefaultProject: ['docs/pages/.well-known/*.ts', 'docs/pages/.well-known/*/*.ts', 'docs/pages/.well-known/*/*/*.ts', 'preview/.build/*.mjs'] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: [...TOOLING, ...ASTRO_SCRIPTS],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
  },
  {
    files: [...SCRIPTS, ...TOOLING, ...ASTRO, ...VUE, ...SVELTE, ...ASTRO_SCRIPTS],
    rules: {
      'prefer-const': ['error', { destructuring: 'all' }],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' }],
    },
  },
  {
    // Only the shipped bundle is held to them. Elsewhere `.astro` imports, plain `.mjs`
    // files and JSON reach the type checker as `any`, so these rules report noise.
    files: SCRIPTS,
    ignores: ['packages/core/js/src/**', ...ASTRO_SCRIPTS],
    rules: unsafeRulesOff,
  },
  {
    files: BUILD_SCRIPTS,
    languageOptions: { parserOptions: { projectService: false, project: './.build/tsconfig.json' } },
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/triple-slash-reference': 'off',
    },
  },
  {
    // `packages/core/tsconfig.json` leaves the specs out, so they are linted without type information
    files: ['packages/core/js/tests/**'],
    extends: [tseslint.configs.disableTypeChecked],
    rules: { '@typescript-eslint/no-explicit-any': 'off' },
  },
  {
    // Bootstrap registers its static Data API handlers unbound, the same as upstream
    files: ['packages/core/js/src/bootstrap/**'],
    rules: { '@typescript-eslint/unbound-method': 'off' },
  },
  {
    // Ambient declarations of globals have to use `var`
    files: ['**/*.d.ts'],
    rules: { 'no-var': 'off' },
  },
  {
    // Inline scripts ship as-is in the demo HTML: they keep the repo's init pattern
    // (`a && b()`, `ready ? init() : on(...)`) and the ES5 style some of them use
    files: ASTRO_SCRIPTS,
    rules: {
      'no-var': 'off',
      '@typescript-eslint/no-unused-expressions': ['error', { allowShortCircuit: true, allowTernary: true }],
      '@typescript-eslint/ban-ts-comment': ['error', { 'ts-nocheck': 'allow-with-description' }],
    },
  },
  ...astro.configs.recommended,
  {
    files: ['**/*.astro/*.ts'],
    languageOptions: { parser: tseslint.parser },
  },
  {
    // Rules only: the configs' own parser setting would replace the Astro parser
    files: ASTRO,
    plugins: { '@typescript-eslint': tseslint.plugin },
    languageOptions: { parserOptions: { parser: tseslint.parser, extraFileExtensions: ['.astro'] } },
    rules: {
      ...js.configs.recommended.rules,
      ...Object.assign({}, ...tseslint.configs.recommended.map((config) => config.rules ?? {})),
      // TypeScript already checks names in the frontmatter and the template
      'no-undef': 'off',
      // Demo components take loosely shaped demo data
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
  // The rules for errors only: Prettier formats these files, `vue-tsc` and `svelte-check` check the types
  ...vue.configs['flat/essential'].map((config) => ({ ...config, files: VUE })),
  ...svelte.configs.recommended.map((config) => ({ ...config, files: config.files ?? SVELTE })),
  ...svelte.configs.prettier.map((config) => ({ ...config, files: config.files ?? SVELTE })),
  {
    files: [...VUE, ...SVELTE],
    plugins: { '@typescript-eslint': tseslint.plugin },
    languageOptions: { parserOptions: { parser: tseslint.parser } },
    rules: {
      ...js.configs.recommended.rules,
      ...Object.assign({}, ...tseslint.configs.recommended.map((config) => config.rules ?? {})),
      'no-undef': 'off',
      // `let { … } = $props()` and `$bindable()` need `let`; the Svelte rule knows them
      'prefer-const': 'off',
    },
  },
  {
    // Files with runes: the Svelte parser reads them and needs the one for TypeScript
    files: ['packages/svelte/**/*.svelte.ts'],
    languageOptions: { parserOptions: { parser: tseslint.parser } },
  },
  {
    // The components have the names of the classes in core, such as Button
    files: VUE,
    rules: { 'vue/multi-word-component-names': 'off', 'prefer-const': ['error', { destructuring: 'all' }] },
  },
  {
    files: SVELTE,
    rules: { 'svelte/prefer-const': ['error', { destructuring: 'all' }] },
  },
)
