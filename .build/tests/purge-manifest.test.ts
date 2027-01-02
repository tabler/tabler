import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { buildManifest, cssClasses, literalWords, markupTriggers } from '../purge-manifest'

let dir: string
const write = (file: string, content: string) => {
  mkdirSync(dirname(join(dir, file)), { recursive: true })
  writeFileSync(join(dir, file), content)
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'purge-manifest-'))
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

describe('cssClasses', () => {
  it('lists the classes of every selector, inside at-rules too', () => {
    expect([...cssClasses('.a .b-c:hover{x:y}@media print{.d>.e{x:y}}')]).toEqual(['a', 'b-c', 'd', 'e'])
  })

  it('does not read a decimal in a value as a class', () => {
    expect([...cssClasses('.a{opacity:.5;margin:0 .25rem}')]).toEqual(['a'])
  })
})

describe('literalWords', () => {
  it('reads the words of string literals and skips comments and identifiers', () => {
    const words = literalWords(`// 'commented'\n/* "block" */\nconst CLASS_NAME_OPEN = 'modal-open'\nconst SELECTOR = ".modal-dialog .x"\nconst t = \`<div class="tip">\``)
    expect([...words].sort()).toEqual(['class', 'div', 'modal-dialog', 'modal-open', 'tip', 'x'])
  })

  it('keeps the code after a string that holds a comment marker', () => {
    const words = literalWords("const url = 'http://example.com'\nconst glob = 'src/*'\nconst open = 'modal-open' /* 'not-this' */\nconst t = `\n// in-template\n`\nconst last = 'tooltip-inner'")
    expect([...words].sort()).toEqual(['example', 'com', 'http', 'in-template', 'modal-open', 'src', 'tooltip-inner'].sort())
  })

  it('reads a template inside a template and skips the identifiers of an expression', () => {
    const words = literalWords('const t = `<div class="${NAME}-panel ${open ? `is-open ${size}` : \'is-closed\'}">end`')
    expect([...words].sort()).toEqual(['-panel', 'class', 'div', 'end', 'is-closed', 'is-open'])
  })

  it('reads a quote inside a comment as part of the comment', () => {
    const words = literalWords("// don't read this\nconst a = 'card-body'\nconst b = 1 // isn't a string\nconst c = 'card-title'")
    expect([...words].sort()).toEqual(['card-body', 'card-title'])
  })
})

describe('markupTriggers', () => {
  it('reads the toggle value a component registers for', () => {
    expect(markupTriggers(`const SELECTOR_DATA_TOGGLE = Manipulator.dataSelector('toggle', 'otp')`)).toEqual(['otp'])
  })

  it('reads the data attribute of a component without a toggle value, in both spellings', () => {
    expect(markupTriggers(`const SELECTOR_DATA_SPY = Manipulator.dataSelector('spy', 'scroll')`)).toEqual(['data-bs-spy', 'data-tblr-spy'])
    expect(markupTriggers(`const ATTRIBUTE_MASK = 'data-mask'`)).toEqual(['data-mask'])
  })

  it('resolves the constants of an attribute written as a template', () => {
    expect(markupTriggers("const NAME = 'sortable'\nconst DATA_ATTRIBUTE = `data-${NAME}`")).toEqual(['data-sortable'])
    expect(markupTriggers('const DATA_ATTRIBUTE = `data-${unknown}`')).toEqual([])
  })

  it('reads DATA_NAME, which the toggle selector is built from', () => {
    expect(markupTriggers(`const DATA_NAME = 'select-all'\nconst S = Manipulator.dataSelector('toggle', DATA_NAME)`)).toEqual(['select-all', 'data-bs-select-all', 'data-tblr-select-all'])
  })

  it('leaves out the attributes many components share', () => {
    expect(markupTriggers(`dataSelector('target')\ndataSelector('dismiss', 'modal')\nconst ATTRIBUTE_VALUE = 'data-value'`)).toEqual([])
  })
})

describe('buildManifest', () => {
  const classes = new Set(['modal', 'modal-open', 'modal-backdrop', 'modal-footer', 'show', 'tooltip', 'tooltip-inner', 'bs-tooltip-hoverable', 'popover', 'number-input', 'number-input-sm', 'otp', 'otp-slot', 'h1'])

  beforeEach(() => {
    write('bootstrap/base-component.ts', `export default class {}`)
    write('bootstrap/util/backdrop.ts', `const NAME = 'backdrop'\nexport const cls = 'modal-backdrop'`)
    write('bootstrap/util/sanitizer.ts', `export const tags = ['h1']`)
    write('bootstrap/modal.ts', `import Base from './base-component'\nimport Backdrop from './util/backdrop'\nconst NAME = 'modal'\nconst CLASS_NAME_OPEN = 'modal-open'\nconst CLASS_NAME_SHOW = 'show'`)
    write('bootstrap/tooltip.ts', `import { sanitize } from './util/sanitizer'\nconst NAME = 'tooltip'\nconst SELECTOR = '.tooltip-inner'`)
    write('bootstrap/popover.ts', `import Tooltip from './tooltip'\nconst NAME = 'popover'`)
    write('bootstrap.ts', `export { default as Modal } from './bootstrap/modal'\nexport const names = ['modal', 'tooltip']`)
    write('number-input.ts', `import Base from './bootstrap/base-component'\nconst NAME = 'numberInput'\nconst CLASS = 'number-input'`)
    write('otp-input.ts', `const NAME = 'otpInput'\nconst SELECTOR_DATA_TOGGLE = Manipulator.dataSelector('toggle', 'otp')\nconst CLASS_NAME_SLOT = 'otp-slot'`)
    write('init.ts', `export const x = 'modal'`)
  })

  it('makes one component of every file with a NAME, with the classes of its string literals', () => {
    const { components } = buildManifest(dir, classes)
    expect(Object.keys(components)).toEqual(['modal', 'number-input', 'otp-input', 'popover', 'tooltip'])
    expect(components['otp-input'].classes).toEqual(['otp', 'otp-slot'])
  })

  it('brings in the classes of the imported files', () => {
    const { components } = buildManifest(dir, classes)
    expect(components.modal.classes).toContain('modal-backdrop')
    expect(components.popover.classes).toEqual(['bs-tooltip-hoverable', 'popover', 'tooltip', 'tooltip-inner'])
  })

  it('adds the classes named after the component, which a script can put together', () => {
    const { components } = buildManifest(dir, classes)
    expect(components.modal.classes).toEqual(['modal', 'modal-backdrop', 'modal-footer', 'modal-open'])
    expect(components.tooltip.classes).toEqual(['bs-tooltip-hoverable', 'tooltip', 'tooltip-inner'])
    expect(components['number-input'].classes).toEqual(['number-input', 'number-input-sm'])
  })

  it('turns a component on by its toggle value, its name and its data attribute', () => {
    expect(buildManifest(dir, classes).components['otp-input'].triggers).toEqual(['data-bs-otp-input', 'data-tblr-otp-input', 'otp', 'otp-input', 'otpinput'])
  })

  it('leaves the state classes out of the components and lists them once', () => {
    const manifest = buildManifest(dir, classes)
    expect(manifest.states).toEqual(['show'])
    expect(manifest.components.modal.classes).not.toContain('show')
  })

  it('does not follow the sanitizer, whose strings are tag names', () => {
    expect(buildManifest(dir, classes).components.tooltip.classes).not.toContain('h1')
  })

  it('gives a camel case NAME a kebab case id and both spellings as triggers', () => {
    expect(buildManifest(dir, classes).components['number-input'].triggers).toEqual(expect.arrayContaining(['number-input', 'numberinput']))
  })

  it('skips the utility files and the barrel', () => {
    const { components } = buildManifest(dir, classes)
    expect(components.backdrop).toBeUndefined()
  })
})
