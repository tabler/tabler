#!/usr/bin/env node
// Writes the token values at the top of DESIGN.md (its yaml front matter) from
// the core SCSS. The prose below them, which says when to use each role, is
// written by hand and left alone.
// Run: pnpm run generate:design  — rewrite the values
//      pnpm run check:design     — fail when the values are stale, or when a role
//                                  has no bullet in the prose (or the other way round)
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderDesignTokens, roleDrift, splitFrontMatter } from './design-tokens'
import { buildStylesheet } from './stylesheet-pipeline'

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..')
const file = join(repoRoot, 'DESIGN.md')
const header = '# Generated from packages/core/scss by .build/generate-design.ts - DO NOT EDIT.\n# Regenerate with: pnpm run generate:design\n'

// Wrapped in main() because the root package is CJS (no top-level await).
const main = async () => {
  const document = existsSync(file) ? splitFrontMatter(readFileSync(file, 'utf8')) : null
  if (!document) throw new Error('DESIGN.md is missing or has no front matter (a block between two `---` lines at the top).')

  const { css } = (await buildStylesheet(join(repoRoot, 'packages/core/scss/tabler.scss'))).expanded
  const frontMatter = header + renderDesignTokens(css)

  if (process.argv[2] !== 'check') {
    writeFileSync(file, `---\n${frontMatter}---\n${document.body}`)
    console.log('✓ Generated the token values in DESIGN.md.')
  } else if (document.frontMatter !== frontMatter) {
    console.error('✖ The token values in DESIGN.md are stale — run "pnpm run generate:design" and commit the result.')
    process.exitCode = 1
  }

  const { undescribed, unknown } = roleDrift(document.body)
  if (undescribed.length > 0) console.error(`✖ DESIGN.md has no bullet for: ${undescribed.join(', ')}`)
  if (unknown.length > 0) console.error(`✖ DESIGN.md describes roles that .build/design-tokens.ts does not list: ${unknown.join(', ')}`)
  if (undescribed.length > 0 || unknown.length > 0) process.exitCode = 1

  if (!process.exitCode && process.argv[2] === 'check') console.log('✓ DESIGN.md is up to date.')
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
