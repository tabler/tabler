// Every entry point (`scss/tabler*.scss`) is compiled on its own and has to come
// out clean. The other suites compile the same files, but through a logger that
// nobody reads, so a `@warn`, a Sass deprecation or a `$variable` that reached
// the css as plain text got past all of them.
import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { compile } from 'sass'
import postcss from 'postcss'
import { isEntry } from '../../../.build/stylesheet-pipeline.ts'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const entries = readdirSync(scssDir).filter(isEntry)

function compileEntry(entry) {
  const warnings = []
  const logger = {
    warn: (message, { deprecation, deprecationType }) => warnings.push(deprecation ? `[${deprecationType.id}] ${message}` : message),
    debug: () => {},
  }
  // The options of .build/stylesheet-pipeline.ts, plus the logger.
  const { css } = compile(path.join(scssDir, entry), { loadPaths: ['node_modules'], style: 'expanded', logger })
  return { css, warnings }
}

// Sass leaves the value of a custom property alone, so `--gap: $spacer` without
// `#{}` is emitted as the text `$spacer`.
function uncompiledValues(css) {
  const found = []
  postcss.parse(css).walkDecls((decl) => {
    if (/\$[a-z_-]|#\{/i.test(decl.value)) found.push(`${decl.prop}: ${decl.value}`)
  })
  return found
}

describe('entry points', () => {
  it('finds the stylesheets the package ships', () => {
    expect(entries).toContain('tabler.scss')
    expect(entries.length).toBeGreaterThan(1)
  })

  describe.each(entries)('%s', (entry) => {
    const { css, warnings } = compileEntry(entry)

    it('compiles without a warning or a Sass deprecation', () => {
      expect(warnings).toEqual([])
    })

    it('emits css', () => {
      expect(postcss.parse(css).nodes.length).toBeGreaterThan(0)
    })

    it('leaves no Sass variable or interpolation in a value', () => {
      expect(uncompiledValues(css)).toEqual([])
    })

    // `.theme-*` is the color role family of Bootstrap 6, which has no `dark`.
    // Dark mode is keyed on `data-bs-theme` / `data-theme`. The visibility
    // helper `.hide-theme-dark` does not match.
    it('has no `.theme-dark` selector', () => {
      const found = []
      postcss.parse(css).walkRules((rule) => {
        if (/\.theme-dark(?![\w-])/.test(rule.selector)) found.push(rule.selector)
      })
      expect(found).toEqual([])
    })
  })
})
