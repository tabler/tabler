import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { compile as compileSass } from 'sass'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { css } = compileSass(path.join(scssDir, 'ui', '_button-group.scss'), { loadPaths: ['node_modules'], style: 'expanded' })
const group = css.replace(/\s+/g, ' ')

describe('btn-group shadow', () => {
  it('draws the drop shadow on the group', () => {
    expect(group).toContain('box-shadow: var(--btn-group-box-shadow);')
  })

  it.each(['btn-group', 'btn-group-vertical'])('drops the drop shadow of the buttons in .%s', (cls) => {
    expect(group).toMatch(new RegExp(`\\.${cls} > \\.btn[,\\s][^{]*\\{[^}]* --shadow-input: 0 0 0 #000;[^}]*\\}`))
  })
})
