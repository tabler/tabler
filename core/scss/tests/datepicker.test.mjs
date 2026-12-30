import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { compile as compileSass } from 'sass'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { css } = compileSass(path.join(scssDir, 'tabler.scss'), { loadPaths: ['node_modules'], style: 'expanded', quietDeps: true, logger: { warn() {}, debug() {} } })
const zIndex = (property) => Number(css.match(new RegExp(`--(?:tblr-)?${property}: (\\d+);`))?.[1])

describe('datepicker popup', () => {
  it.each(['dialog-zindex', 'offcanvas-zindex'])('sits above --%s', (property) => {
    expect(zIndex(property)).toBeGreaterThan(0)
    expect(zIndex('datepicker-zindex')).toBeGreaterThan(zIndex(property))
  })
})
