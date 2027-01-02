import { describe, it, expect } from 'vitest'
import { getRegistry } from '../../src/bootstrap/util/component-functions'
import '../../tabler'
import '../../src/map'
import '../../src/vector-map'
import '../../src/rail'

// Every data attribute works as `data-bs-*` and as `data-tblr-*`. Manipulator
// is the only module that knows the two prefixes; these checks keep it so.

const attributes = (selector: string, prefix: string): string[] => [...selector.matchAll(new RegExp(`\\[data-${prefix}-([^\\]]+)\\]`, 'g'))].map(([, attribute]) => attribute as string).sort()

// Raw source of every module, comments removed.
const sources = Object.entries(import.meta.glob<string>('../../src/**/*.ts', { query: '?raw', import: 'default', eager: true })).map(([file, source]) => ({
  file: file.replace('../../src/', ''),
  code: source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, ''),
}))

describe('data attribute alias', () => {
  it('has registered plugins to check', () => {
    expect(getRegistry().length).toBeGreaterThan(20)
    expect(sources.length).toBeGreaterThan(50)
  })

  it.each(
    getRegistry()
      .filter(({ selector }) => selector)
      .map(({ Plugin, selector }) => [Plugin.NAME, selector as string]),
  )('%s is registered for both prefixes', (_name, selector) => {
    expect(attributes(selector, 'tblr')).toEqual(attributes(selector, 'bs'))
  })

  it('writes the tblr prefix in Manipulator only', () => {
    const offenders = sources.filter(({ file, code }) => file !== 'bootstrap/dom/manipulator.ts' && /data-tblr-|dataset\.tblr|['"`]tblr[A-Z]/.test(code)).map(({ file }) => file)

    expect(offenders).toEqual([])
  })

  it('builds no selector for one prefix only', () => {
    const offenders = sources.filter(({ file, code }) => file !== 'bootstrap/dom/manipulator.ts' && /['"`][^'"`\n]*\[data-bs-(?!theme|layout|sidebar|navbar|popper)/.test(code)).map(({ file }) => file)

    expect(offenders).toEqual([])
  })
})
