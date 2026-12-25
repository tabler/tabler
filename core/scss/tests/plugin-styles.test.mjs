import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { buildStylesheet } from '../../../.build/stylesheet-pipeline.ts'
import postcss from 'postcss'

// `tabler-core.css` and `tabler-plugins.css` are `tabler.css` cut in two: a page
// that loads both must get every rule of `tabler.css`, and no other rule.
const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

/** Every rule of a stylesheet as text, with the at-rules it sits in. */
async function rules(entry) {
  const { css } = (await buildStylesheet(path.join(scssDir, entry))).ltr
  const found = []
  const walk = (parent, context) =>
    parent.each((node) => {
      // Each file states its own encoding, so the two halves have it twice
      if (node.type === 'comment' || (node.type === 'atrule' && node.name === 'charset')) return
      if (node.type === 'atrule' && node.nodes && !/keyframes|font-face/.test(node.name)) return walk(node, `${context}@${node.name} ${node.params} `)
      found.push(context + node.toString().replace(/\s+/g, ' '))
    })

  walk(postcss.parse(css), '')
  return found
}

/** `part` without the rules of `whole` it does not keep in order. */
function outOfOrder(part, whole) {
  let index = 0
  for (const rule of whole) if (rule === part[index]) index++
  return part.slice(index, index + 1)
}

/** The partials under `scss/` that read `$enable-plugins`, as `@forward` paths. */
function partialsWithFlag(dir = scssDir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((file) => {
    const full = path.join(dir, file.name)
    if (file.isDirectory()) return file.name === 'tests' ? [] : partialsWithFlag(full)
    if (!file.name.startsWith('_') || !/@if \$enable-plugins/.test(readFileSync(full, 'utf8'))) return []
    return [
      path
        .relative(scssDir, full)
        .replace(/(^|\/)_/, '$1')
        .replace(/\.scss$/, ''),
    ]
  })
}

describe('plugin styles', () => {
  it('tabler-core and tabler-plugins hold the rules of tabler, each once and in the same order', async () => {
    const [all, core, plugins] = await Promise.all(['tabler.scss', 'tabler-core.scss', 'tabler-plugins.scss'].map(rules))

    expect(plugins.length).toBeGreaterThan(100)
    expect([...core, ...plugins].sort()).toEqual([...all].sort())
    expect(outOfOrder(core, all)).toEqual([])
    expect(outOfOrder(plugins, all)).toEqual([])
  }, 60_000)

  it('tabler-plugins forwards every partial that reads $enable-plugins, and no other', () => {
    const forwarded = [...readFileSync(path.join(scssDir, 'tabler-plugins.scss'), 'utf8').matchAll(/^@forward '(ui\/[\w/-]+)'/gm)].map((match) => match[1])
    expect(forwarded.sort()).toEqual(partialsWithFlag().sort())
  })
})
