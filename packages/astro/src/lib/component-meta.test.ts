import { describe, expect, it } from 'vitest'
import type { ComponentMeta } from './component-meta'
import design from '../../../../DESIGN.md?raw'

const metaFiles = import.meta.glob<Record<string, ComponentMeta>>('../components/**/*.meta.ts', { eager: true })
const components = Object.keys(import.meta.glob('../components/**/*.astro'))

// The components DESIGN.md names as not part of the system, as "- `Tag`, `TagList`: ...".
const section = design.split('\n## Components\n')[1]?.split('\n## ')[0] ?? ''
const exempt = [...section.matchAll(/^- (`\w+`(?:, `\w+`)*):/gm)].flatMap((match) => [...(match[1] ?? '').matchAll(/\w+/g)].map(([name]) => name))

describe('component metadata', () => {
  it('covers every component that DESIGN.md does not leave out', () => {
    expect(exempt.length).toBeGreaterThan(0)
    const missing = components.filter((path) => !(path.replace('.astro', '.meta.ts') in metaFiles) && !exempt.includes(path.split('/').pop()?.replace('.astro', '') ?? ''))
    expect(missing).toEqual([])
  })

  it('finds the files', () => {
    expect(Object.keys(metaFiles).length).toBeGreaterThan(0)
  })

  it.each(Object.entries(metaFiles))('%s describes the component next to it', (path, module) => {
    const metas = Object.values(module)
    expect(metas).toHaveLength(1)

    const [meta] = metas
    expect(components).toContain(path.replace('.meta.ts', '.astro'))
    expect(path).toMatch(new RegExp(`/${meta?.component}\\.meta\\.ts$`))
    expect(meta?.example).toContain(`<${meta?.component}`)
  })

  it.each(Object.entries(metaFiles))('%s says why and what to do instead', (_path, module) => {
    for (const meta of Object.values(module)) {
      for (const entry of meta.whenNotToUse) {
        expect(entry.when.trim()).not.toBe('')
        expect(entry.why.trim()).not.toBe('')
        expect(entry.instead.trim()).not.toBe('')
      }
      for (const selector of meta.replaces ?? []) expect(selector).toMatch(/^\.[\w-]+$/)
    }
  })

  it('never claims one class for two components', () => {
    const claimed = Object.values(metaFiles).flatMap((module) => Object.values(module).flatMap((meta) => meta.replaces ?? []))
    expect(claimed).toHaveLength(new Set(claimed).size)
  })
})
