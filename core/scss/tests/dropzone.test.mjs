import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { compile as compileSass } from 'sass'
import postcss from 'postcss'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { css } = compileSass(path.join(scssDir, 'ui', 'forms', '_form-dropzone.scss'), { loadPaths: ['node_modules'], style: 'expanded' })
const rules = postcss.parse(css)

describe('dropzone styles', () => {
  it('keeps the file input visually hidden inside the component', () => {
    expect(css).toMatch(/:where\(\.dropzone\) \.dropzone-input \{[^}]*width: 1px !important;/)
  })

  it('scopes dropzone part and state selectors to the component', () => {
    rules.walkRules((rule) => {
      for (const selector of rule.selectors) {
        if (selector !== '.dropzone') {
          expect(selector).toMatch(/^(?:\.dropzone-dragover)?:where\(\.dropzone\) /)
        }
      }
    })
  })
})
