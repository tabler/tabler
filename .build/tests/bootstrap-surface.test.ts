import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { cssSurface, jsSurface, missingNames, type JsSurface } from '../../core/.build/bootstrap-surface'

describe('cssSurface', () => {
  it('reads classes, also the ones with an escaped prefix', () => {
    const names = cssSurface('.btn:hover, .md\\:d-none { color: red; } .\\32 xl\\:col-6 { width: 50%; }')
    expect([...names].sort()).toEqual(['.2xl:col-6', '.btn', '.md:d-none'])
  })

  it('drops the prefix of a custom property and notes the element it is declared on', () => {
    const bootstrap = cssSurface('.a .btn:not(.x):hover { --bs-btn-bg: red; }')
    const tabler = cssSurface('.a .btn:not(.x):hover { --tblr-btn-bg: blue; }')
    expect(bootstrap).toEqual(tabler)
    expect([...bootstrap].filter((name) => name.startsWith('--'))).toEqual(['--btn-bg', '--btn-bg on .btn'])
  })

  it('opens :is() and :where(), and takes a theme selector for the root', () => {
    const names = cssSurface(':where(.nav, .navbar-nav) { --bs-gap: 0; } [data-bs-theme=dark] { --bs-body-bg: #000; }')
    expect(names).toContain('--gap on .nav')
    expect(names).toContain('--gap on .navbar-nav')
    expect(names).toContain('--body-bg on :root')
  })

  it('reads attributes, with the value only where it picks a plugin', () => {
    const names = cssSurface('[data-bs-toggle="tab"] { color: red; } [data-bs-placement^=top] { color: red; } [data-bs-strength=weak] { color: red; }')
    expect([...names].sort()).toEqual(['attribute data-bs-placement', 'attribute data-bs-strength', 'attribute data-bs-toggle', 'attribute data-bs-toggle="tab"'])
  })

  it('does not count a custom property that is only read', () => {
    expect(cssSurface('a { color: var(--bs-link-color); }').size).toBe(0)
  })
})

const SOURCES: Record<string, string> = {
  'index.ts': `
    export { default as Box } from './box'
    export type { Nothing } from './box'
  `,
  'base.ts': `
    import EventHandler from './event-handler'
    class Base {
      _element!: HTMLElement
      static get NAME(): string { throw new Error('abstract') }
      static get EVENT_KEY(): string { return \`.bs.\${this.NAME}\` }
      static get Default(): Record<string, unknown> { return {} }
      static eventName(name: string): string { return \`\${name}\${this.EVENT_KEY}\` }
      dispose(): void {}
      _fire(name: string): void { EventHandler.trigger(this._element, name) }
      open(): void { EventHandler.trigger(this._element, (this.constructor as typeof Base).eventName('open')) }
    }
    export const DefaultBase = { shared: true }
    export default Base
  `,
  'event-handler.ts': `export default { trigger(element: unknown, event: string): void {} }`,
  'manipulator.ts': `export default { dataSelector(key: string, value?: string): string { return key }, getAttribute(element: unknown, key: string): string { return key } }`,
  'box.ts': `
    import Base, { DefaultBase } from './base'
    import EventHandler from './event-handler'
    import Manipulator from './manipulator'
    const NAME = 'box'
    const EVENT_KEY = \`.bs.\${NAME}\`
    const EVENT_HIDE = \`hide\${EVENT_KEY}\`
    const EVENT_CLICK = \`click\${EVENT_KEY}\`
    const SELECTOR = Manipulator.dataSelector('toggle', NAME)
    const Default = { ...DefaultBase, backdropColor: 'red' }
    export type Nothing = string
    class Box extends Base {
      protected secret(): void {}
      static get NAME() { return NAME }
      static get Default() { return Default }
      static get DefaultType() { return { lazy: 'boolean' } }
      toggle(flag: boolean): void {
        this._fire(EVENT_HIDE)
        EventHandler.trigger(this._element, flag ? \`on\${EVENT_KEY}\` : \`off\${EVENT_KEY}\`)
        for (const type of ['show', 'shown']) EventHandler.trigger(this._element, Box.eventName(type))
        EventHandler.trigger(this._element, 'input')
        Manipulator.getAttribute(this._element, 'box-label')
        this._element.dataset.bsBoxOrder = '1'
        this._element.addEventListener(EVENT_CLICK, () => {})
      }
    }
    export default Box
  `,
}

describe('jsSurface', () => {
  let root: string
  let surface: JsSurface

  const write = (files: Record<string, string>) => {
    for (const [name, source] of Object.entries(files)) {
      mkdirSync(dirname(join(root, name)), { recursive: true })
      writeFileSync(join(root, name), source)
    }
  }
  const named = (kind: string) =>
    [...surface.names]
      .filter((name) => name.startsWith(`${kind} `))
      .map((name) => name.slice(kind.length + 1))
      .sort()

  beforeAll(() => {
    root = realpathSync(mkdtempSync(join(tmpdir(), 'bootstrap-surface-')))
    write(SOURCES)
    surface = jsSurface(join(root, 'index.ts'), root)
  })
  afterAll(() => rmSync(root, { recursive: true, force: true }))

  it('lists the exported plugins, not the types', () => {
    expect(named('export')).toEqual(['Box'])
  })

  it('lists public methods with the inherited ones, and static members', () => {
    expect(named('method')).toEqual(['Box.dispose()', 'Box.open()', 'Box.toggle()'])
    expect(named('static')).toEqual(['Box.Default', 'Box.DefaultType', 'Box.EVENT_KEY', 'Box.NAME', 'Box.eventName'])
  })

  it('lists the options of Default and DefaultType, also spread ones', () => {
    expect(named('option')).toEqual(['Box.backdropColor', 'Box.lazy', 'Box.shared'])
  })

  it('follows an event name through constants, conditions, loops, parameters and the base class', () => {
    expect(named('event')).toEqual(['hide.bs.box', 'off.bs.box', 'on.bs.box', 'open.bs.box', 'show.bs.box', 'shown.bs.box'])
    expect(surface.unresolved).toEqual([])
  })

  it('lists the attributes of selectors, reads, the dataset and the options', () => {
    expect(named('attribute')).toEqual(['data-bs-backdrop-color', 'data-bs-box-label', 'data-bs-box-order', 'data-bs-lazy', 'data-bs-shared', 'data-bs-toggle', 'data-bs-toggle="box"'])
  })

  it('reports an event name it cannot read', () => {
    write({ 'odd.ts': `import EventHandler from './event-handler'\nexport class Odd {\n  go() { EventHandler.trigger(null, String(Math.random())) }\n}` })
    expect(jsSurface(join(root, 'odd.ts'), root).unresolved).toEqual(['odd.ts:3'])
  })
})

describe('missingNames', () => {
  const missing = (reference: string[], tabler: string[]) => missingNames(new Set(reference), new Set(tabler))

  it('returns the names Tabler does not have, by kind', () => {
    expect(missing(['event a.bs.b', '--x', '.b', '.a', '.c'], ['.c'])).toEqual(['.a', '.b', '--x', 'event a.bs.b'])
  })

  it('reports a missing custom property once, without its places', () => {
    expect(missing(['--x', '--x on .btn'], [])).toEqual(['--x'])
  })

  it('accepts a custom property with one shared place', () => {
    expect(missing(['--x', '--x on .btn', '--x on .active'], ['--x', '--x on .btn'])).toEqual([])
  })

  it('reports a custom property declared only somewhere else', () => {
    expect(missing(['--x', '--x on .nav'], ['--x', '--x on .nav-lg'])).toEqual(['--x on .nav'])
  })
})
