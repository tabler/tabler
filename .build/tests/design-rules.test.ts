import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { buttonMeta } from '../../shared/ui/Button.meta.ts'
import { navMeta } from '../../shared/ui/Nav.meta.ts'
import { navLinkMeta } from '../../shared/ui/NavLink.meta.ts'
import { tableMeta } from '../../shared/ui/Table.meta.ts'
import type { ComponentMeta } from '../../shared/lib/component-meta.ts'
import { checkedPath, checkSource, componentProps, componentTag, type DesignSystem, type Finding, listFiles, loadDesignSystem, newFindings, parseDesign, rolesFor, shrinkBaseline, toBaseline } from '../design-rules.mts'

const system: DesignSystem = {
  componentFolder: 'shared/ui',
  checkedFolders: ['preview/pages', 'shared/components'],
  componentProperties: ['navbar-logo-color'],
  rawColorFolders: ['shared/components/marketing/brands'],
  allowedClasses: ['mb-*', 'w-*', 'd-*'],
  allowedStyles: ['--tblr-*'],
  tokens: new Set(['primary', 'border-color']),
  deprecated: { muted: 'secondary' },
  roles: new Map([
    ['primary', ['oklch(54.6% 0.1724 254.2deg)', 'oklch(54.6% 0.1724 254.2deg)']],
    ['bg-surface', ['#fff', '#222']],
    ['border-color', ['#e5e5e5', '#444']],
    ['hover', ['#e5e5e5', '#333']],
  ]),
  components: new Map([
    [
      'Button',
      {
        component: 'Button',
        whenNotToUse: [{ when: '`class="btn-lg"` or `is-*`', why: 'There is a prop.', instead: '`size="lg"`' }],
        limits: { maxLabelChars: 10, maxPerView: { prop: 'color', value: 'primary', max: 1 } },
        replaces: ['.btn'],
        example: '<Button text="Save" />',
        allowedClasses: ['btn-pill'],
      },
    ],
    ['form/Check', { component: 'Check', whenNotToUse: [], example: '<Check />', allowedStyles: ['height'] }],
  ]),
}

const page = (markup: string, imports = "import Button from '@ui/Button.astro'\nimport Check from '../../shared/ui/form/Check.astro'") => checkSource('preview/pages/a.astro', `---\n${imports}\n---\n\n${markup}\n`, system)
const keys = (findings: Finding[]) => findings.map(({ rule, text }) => `${rule} ${text}`)

describe('parseDesign', () => {
  const design = parseDesign(readFileSync(join(import.meta.dirname, '../../DESIGN.md'), 'utf8'))

  it('reads the policy from the real DESIGN.md', () => {
    expect(design.componentFolder).toBe('shared/ui')
    expect(design.checkedFolders).toContain('preview/pages')
    expect(design.allowedClasses).toContain('mb-*')
    expect(design.allowedStyles).toEqual(['--tblr-*'])
    expect(design.deprecated).toEqual({ muted: 'secondary' })
    expect(design.checkedFolders).not.toContain('shared/components/marketing/brands')
    expect(design.componentProperties).toEqual(['navbar-logo-color'])
    expect(design.rawColorFolders).toEqual(['shared/components/marketing/brands'])
    expect(design.roles.get('bg-surface')?.[0]).toBe('#fff')
  })

  it('fails when a part of the policy is gone, instead of checking nothing', () => {
    const source = readFileSync(join(import.meta.dirname, '../../DESIGN.md'), 'utf8')
    expect(() => parseDesign(source.replace('- Classes:', '- Klasy:'))).toThrow('"Classes"')
    expect(() => parseDesign(source.replace('\n## Components\n', '\n## Parts\n'))).toThrow('Components')
  })
})

it('names the file and the line of a syntax error', () => {
  expect(() => page('<p>\n{a b}</p>')).toThrow(/^preview\/pages\/a\.astro:\d+ syntax /)
})

describe('hand-written components', () => {
  it('reports a class a component replaces, in every way a class can be written', () => {
    expect(keys(page('<button class="btn btn-primary">A</button>'))).toEqual(['raw-element button.btn'])
    expect(keys(page("<a class={`btn ${on ? 'x' : ''}`}>A</a>"))).toEqual(['raw-element a.btn'])
    expect(keys(page("<a class:list={['btn', on && 'x']}>A</a>"))).toEqual(['raw-element a.btn'])
    expect(keys(page('<a class:list={{ btn: on }}>A</a>'))).toEqual(['raw-element a.btn'])
  })

  it('leaves a longer name and a name built at run time alone', () => {
    expect(page('<button class="btn-close">A</button>')).toEqual([])
    expect(page('<button class={`btn-${size}`}>A</button>')).toEqual([])
    expect(page("<button class={`my-${a ? 'btn' : 'x'}`}>A</button>")).toEqual([])
    expect(page("<button class={a === 'btn' ? 'x' : 'y'}>A</button>")).toEqual([])
  })
})

describe('the element a component renders', () => {
  const card = { component: 'Card', whenNotToUse: [], replaces: ['.card'], example: '<Card />' }
  const withTag = (tag: ReturnType<typeof componentTag>) => ({ ...system, components: new Map<string, ComponentMeta>([['Card', card]]), tags: new Map(tag ? [['Card', tag]] : []) })
  const message = (markup: string, tag: ReturnType<typeof componentTag>) => checkSource('preview/pages/a.astro', `---\n---\n\n${markup}\n`, withTag(tag))[0]?.message ?? ''

  it('reads the `as` prop when it sets the outer element', () => {
    expect(componentTag('---\ntype P = { as?: HTMLTag }\nconst { as: Element = \'div\' } = Astro.props\n---\n\n<!-- BEGIN -->\n<Element class="card"><slot /></Element>\n')).toEqual({ default: 'div', accepts: 'any' })
    expect(componentTag("---\ninterface Props { as?: 'div' | 'form' | undefined }\nconst { as: Element = 'div' } = Astro.props\n---\n\n<Element class=\"drawer\" />\n")).toEqual({ default: 'div', accepts: ['div', 'form'] })
  })

  it('ignores an `as` that sets an element inside the component, and a component without one', () => {
    expect(componentTag('---\ntype P = { as?: HTMLTag }\nconst { as: TitleTag = \'h2\' } = Astro.props\n---\n\n<div class="card-header"><TitleTag /></div>\n')).toBeUndefined()
    expect(componentTag('---\nconst { title } = Astro.props\n---\n\n<div class="card" />\n')).toBeUndefined()
  })

  it('suggests `as` when the hand-written element is another tag', () => {
    expect(message('<form class="card"></form>', { default: 'div', accepts: 'any' })).toContain('Use <Card as="form">')
    expect(message('<div class="card"></div>', { default: 'div', accepts: 'any' })).toContain('Use <Card> from')
    expect(message('<section class="card"></section>', { default: 'div', accepts: ['div', 'form'] })).toContain('Use <Card> inside or around the <section>, because Card has no as="section"')
    expect(message('<form class="card"></form>', undefined)).toContain('Use <Card> from')
  })
})

describe('the metadata of buttons', () => {
  it('names the prop for a class that has one', () => {
    const real = { ...system, components: new Map<string, ComponentMeta>([['Button', buttonMeta]]) }
    const check = (markup: string) => checkSource('preview/pages/a.astro', `---\nimport Button from '@ui/Button.astro'\n---\n\n${markup}\n`, real)
    expect(check('<Button class="btn-action" />')[0]?.message).toContain('Instead: `action`.')
    expect(check('<Button class="menu-toggle" />')[0]?.message).toContain('Instead: `caret`.')
    expect(check('<Button action caret class="menu-toggle-split" />')).toEqual([])
  })
})

describe('the metadata of navs and tables', () => {
  const real = {
    ...system,
    components: new Map<string, ComponentMeta>([
      ['Nav', navMeta],
      ['NavLink', navLinkMeta],
      ['Table', tableMeta],
    ]),
  }
  const check = (markup: string) => keys(checkSource('preview/pages/a.astro', `---\nimport NavLink from '@ui/NavLink.astro'\nimport Table from '@ui/Table.astro'\n---\n\n${markup}\n`, real))

  it('reports a nav or a table written by hand, but not a link of the navbar or a plain table', () => {
    expect(check('<ul class="nav nav-tabs"></ul>')).toEqual(['raw-element ul.nav'])
    expect(check('<div class="table-responsive"><table class="table card-table"></table></div>')).toEqual(['raw-element div.table-responsive', 'raw-element table.table'])
    expect(check('<a class="nav-link">A</a><table></table>')).toEqual([])
  })

  it('allows only the classes the metadata lists', () => {
    expect(check('<NavLink class="p-3 text-start" /><Table label="A" class="text-tabular mb-3" />')).toEqual([])
    expect(check('<NavLink class="p-4" /><Table label="A" class="text-nowrap" />')).toEqual(['component-class NavLink.p-4', 'component-class Table.text-nowrap'])
  })
})

describe('what a caller adds to a component', () => {
  it('allows the shared list and the list of the component', () => {
    expect(page('<Button class="mb-3 w-100 btn-pill" style="--tblr-x: 1" />')).toEqual([])
  })

  it('allows a listed class behind every variant prefix', () => {
    for (const variant of ['sm', 'md', 'lg', 'xl', '2xl', 'xxl', 'print', 'hover']) {
      expect(page(`<Button class="${variant}:mb-3" />`)).toEqual([])
    }
    expect(keys(page('<Button class="2xl:shadow" />'))).toEqual(['component-class Button.2xl:shadow'])
  })

  it('reports the rest, with the fix from the metadata when there is one', () => {
    const [finding] = page('<Button class="btn-lg" />')
    expect(finding).toMatchObject({ rule: 'component-class', text: 'Button.btn-lg', line: 6 })
    expect(finding?.message).toContain('There is a prop. Instead: `size="lg"`.')
    expect(page('<Button class="shadow" />')[0]?.message).toContain('Use a prop of Button')
  })

  it('follows the import, not the name', () => {
    expect(keys(page('<Btn class="shadow" />', "import Btn from '@ui/Button.astro'"))).toEqual(['component-class Button.shadow'])
    expect(page('<Button class="shadow" />', "import Button from '../parts/Button.astro'")).toEqual([])
  })

  it('checks style keys, and ignores a prop that is only called style', () => {
    expect(keys(page('<Button style="color: red" />'))).toEqual(['component-style Button.color'])
    expect(page('<Check style="height: 1rem" />')).toEqual([])
    expect(page('<Button style="short" />')).toEqual([])
  })
})

describe('a class that is not written in the attribute', () => {
  const file = (frontmatter: string, markup: string) => keys(checkSource('preview/pages/a.astro', `---\nimport Button from '@ui/Button.astro'\n${frontmatter}\n---\n\n${markup}\n`, system))

  it('follows a constant, an array of classes and the property of an object', () => {
    expect(file("const extra = on ? 'p-5' : undefined", '<Button class={extra} />')).toEqual(['component-class Button.p-5'])
    expect(file("const classes = ['mb-3', on && 'p-5'].filter(Boolean).join(' ')", '<Button class={classes} />')).toEqual(['component-class Button.p-5'])
    expect(file("const items = [{ class: 'p-5' }, { class: 'mb-2' }]", '{items.map((item) => <Button class={item.class} />)}')).toEqual(['component-class Button.p-5'])
    expect(file("const classes = ['btn']", '<a class:list={classes}>A</a>')).toEqual(['raw-element a.btn'])
  })

  it('reads a spread', () => {
    expect(file('', "<Button {...{ class: 'p-5' }} />")).toEqual(['component-class Button.p-5'])
    expect(file("const extra = { class: 'p-5' }", '<Button {...(on ? extra : {})} />')).toEqual(['component-class Button.p-5'])
    expect(file('', "<Button {...{ class: 'mb-3' }} />")).toEqual([])
  })

  it('leaves a class from the props, a prop of another name and a loop of names alone', () => {
    expect(file('const { class: className, ...rest } = Astro.props', '<Button class={className} {...rest} />')).toEqual([])
    expect(file('', "<Button {...{ size: 'p-5' }} />")).toEqual([])
    expect(file('const a = b\nconst b = a', '<Button class={a} />')).toEqual([])
  })
})

describe('a class the metadata refuses', () => {
  const refuses = (when: string): DesignSystem => ({ ...system, components: new Map<string, ComponentMeta>([['Button', { component: 'Button', whenNotToUse: [{ when, why: 'There is a prop.', instead: '`block`' }], example: '<Button />' }]]) })
  const check = (when: string, markup: string) => checkSource('preview/pages/a.astro', `---\nimport Button from '@ui/Button.astro'\nimport Bar from '@ui/Bar.astro'\n---\n\n${markup}\n`, refuses(when))

  it('wins over the list in DESIGN.md', () => {
    expect(check('`class="w-100"` to fill the width', '<Button class="w-100 mb-3" />').map(({ message }) => message)).toEqual(['`w-100` is not allowed on <Button>. There is a prop. Instead: `block`.'])
    expect(check('`class="w-100"` to fill the width', '<Button class="md:w-100 w-50" />')).toEqual([])
  })

  it('counts only inside the parent it names', () => {
    expect(keys(check('`class="mb-0"` inside `Bar`', '<Bar><div><Button class="mb-0" /></div></Bar>'))).toEqual(['component-class Button.mb-0'])
    expect(check('`class="mb-0"` inside `Bar`', '<Button class="mb-0" />')).toEqual([])
  })
})

describe('the props in a message', () => {
  it('reads them from the source, without the ones every component has', () => {
    expect(componentProps("---\ninterface Props {\n  /** how big: 'sm' */\n  size?: 'sm' | undefined\n  block?: boolean\n  class?: string\n  [key: string]: unknown\n}\nconst { size } = Astro.props\n---\n<div />\n")).toEqual(['size', 'block'])
  })

  it('names them when the metadata has no fix', () => {
    const [finding] = checkSource('preview/pages/a.astro', '---\nimport Button from \'@ui/Button.astro\'\n---\n\n<Button class="p-5" />\n', { ...system, props: new Map([['Button', ['size', 'block']]]) })
    expect(finding?.message).toContain('Use a prop of Button (size, block)')
  })

  it('does not send anyone to a prop when the component has none', () => {
    const [finding] = checkSource('preview/pages/a.astro', '---\nimport Button from \'@ui/Button.astro\'\n---\n\n<Button class="p-5" />\n', { ...system, props: new Map([['Button', []]]) })
    expect(finding?.message).toContain('Button has no prop for its look: put the class on an element around or inside it.')
  })
})

describe('the examples in the metadata', async () => {
  const real = await loadDesignSystem(join(import.meta.dirname, '../..'))
  const paths = new Map([...real.components.keys()].map((path) => [path.split('/').pop() ?? '', path]))

  it.each([...real.components.values()].map(({ component, example }) => [component, example]))('%s follows the rules', (_component, example) => {
    const names = new Set([...example.matchAll(/<([A-Z]\w*)/g)].map((match) => match[1] ?? ''))
    const imports = [...names].filter((name) => paths.has(name)).map((name) => `import ${name} from '@ui/${paths.get(name)}.astro'`)
    expect(checkSource('preview/pages/example.astro', `---\n${imports.join('\n')}\n---\n\n${example}\n`, real).map(({ message }) => message)).toEqual([])
  })
})

describe('tokens and colors', () => {
  it('reports an old token once, also on a component', () => {
    expect(keys(page('<Button class="fg-muted" />'))).toEqual(['deprecated-token fg-muted'])
    expect(keys(page('<Button color="muted" />'))).toEqual(['deprecated-token color=muted'])
    expect(keys(page('<i style="color: var(--tblr-muted)" />'))).toEqual(['deprecated-token --tblr-muted'])
    expect(page('<i class="breadcrumb-muted" />')).toEqual([])
  })

  it('reports an unknown token', () => {
    expect(keys(page('<i style="color: var(--tblr-nope)" />'))).toEqual(['unknown-token --tblr-nope'])
    expect(page('<i style={`color: var(--tblr-gray-${step})`} />')).toEqual([])
    expect(page('<i style="color: var(--tblr-primary)" />')).toEqual([])
  })

  it('accepts a component property that DESIGN.md lists', () => {
    expect(page('<path style="fill: var(--tblr-navbar-logo-color)" />')).toEqual([])
    expect(keys(page('<path style="fill: var(--tblr-navbar-bg)" />'))).toEqual(['unknown-token --tblr-navbar-bg'])
  })

  it('reports raw colors in styles and color attributes, not in content', () => {
    expect(keys(page('<i style="color: #123456" />'))).toEqual(['raw-color #123456'])
    expect(keys(page('<path fill="#abc" />'))).toEqual(['raw-color #abc'])
    expect(page('<input value="#123456" data-color="#123456" />')).toEqual([])
    expect(page('<a href="#abc">#123456</a>')).toEqual([])
  })

  it('skips only raw colors in a brand folder', () => {
    const brand = (file: string) => keys(checkSource(file, '<path fill="#abc" style="color: var(--tblr-nope)" />', system))
    expect(brand('shared/components/marketing/brands/A.astro')).toEqual(['unknown-token --tblr-nope'])
    expect(brand('shared/components/marketing/A.astro')).toEqual(['raw-color #abc', 'unknown-token --tblr-nope'])
  })

  it('suggests a role only when one fits', () => {
    expect(rolesFor('#ffffff', system)).toEqual(['bg-surface'])
    expect(rolesFor('#e5e5e5', system)).toEqual(['border-color', 'hover'])
    expect(rolesFor('#ff00ff', system)).toEqual([])
    expect(rolesFor('#ffffff80', system)).toEqual([])
    expect(page('<i style="color: #e5e5e5" />')[0]?.message).toContain('choose by the job')
  })
})

describe('limits', () => {
  it('measures a literal label, in the prop or between the tags', () => {
    expect(keys(page('<Button text="A label too long" />'))).toEqual(['label-length Button: A label too long'])
    expect(keys(page('<Button>A label too long</Button>'))).toEqual(['label-length Button: A label too long'])
    expect(page('<Button text={label} />')).toEqual([])
  })

  it('counts a prop value per file', () => {
    expect(page('<Button color="primary" />')).toEqual([])
    expect(keys(page('<Button color="primary" /><Button color="primary" /><Button color="primary" />'))).toEqual(['too-many Button color=primary', 'too-many Button color=primary'])
  })

  it('counts a prop value per view: a card, a dialog, a side panel or a tab', () => {
    const imports = "import Button from '@ui/Button.astro'\nimport Card from '@ui/Card.astro'\nimport Dialog from '@ui/Dialog.astro'"
    expect(page('<Card><Button color="primary" /></Card><Card><div><Button color="primary" /></div></Card><Dialog><Button color="primary" /></Dialog><Button color="primary" />', imports)).toEqual([])
    expect(page('<div class="tab-pane"><Button color="primary" /></div><div class:list={["drawer", floating && "drawer-floating"]}><Button color="primary" /></div>')).toEqual([])
    expect(page('<TabPane id="a"><Button color="primary" /></TabPane><TabPane id="b"><Button color="primary" /></TabPane>', `${imports}\nimport TabPane from '@ui/TabPane.astro'`)).toEqual([])
    expect(keys(page('<Card><Button color="primary" /><p><Button color="primary" /></p></Card>', imports))).toEqual(['too-many Button color=primary'])
    expect(keys(page('<Card><Card><Button color="primary" /></Card><Button color="primary" /></Card>', imports))).toEqual([])
    expect(keys(page('<div class="card-body"><Button color="primary" /></div><Button color="primary" />'))).toEqual(['too-many Button color=primary'])
  })
})

describe('exceptions', () => {
  const primary = '<Button color="primary" />'
  const allow = (text: string) => `{/* design-rules-allow ${text} */}`

  it('excuses the next element from one rule', () => {
    expect(page(`${primary}\n${allow('too-many: same button')}\n${primary}`)).toEqual([])
    expect(page(`${allow('too-many: same button')}\n${primary}\n${primary}`)).toEqual([])
    expect(page(`${allow('unknown-token: from a plugin')}\n<i style="color: var(--tblr-nope)" />`)).toEqual([])
    expect(keys(page(`${allow('too-many: same button')}${primary}${primary}${primary}`))).toEqual(['too-many Button color=primary'])
    expect(keys(page(`${allow('raw-element: a demo')}\n<a class="btn"><b class="btn" /></a>`))).toEqual(['raw-element b.btn'])
  })

  it('fails without a reason', () => {
    expect(keys(page(`${primary}${allow('too-many')}${primary}`))).toEqual(['too-many Button color=primary', 'exception too-many'])
    expect(keys(page(`${primary}${allow('too-many:')}${primary}`))).toEqual(['too-many Button color=primary', 'exception too-many'])
    expect(keys(page(`${primary}${allow('too-many same button')}${primary}`))).toEqual(['too-many Button color=primary', 'exception too-many same button'])
    expect(keys(page(`${allow('')}<p />`))).toEqual(['exception '])
  })

  it('fails when there is nothing to excuse', () => {
    expect(keys(page(`${allow('too-many: same button')}${primary}`))).toEqual(['exception too-many'])
    expect(keys(page(`${primary}${allow('too-many: same button')}<p>${primary}</p>`))).toEqual(['too-many Button color=primary', 'exception too-many'])
  })
})

describe('baseline', () => {
  const raw = '<a class="btn">A</a>'

  it('survives moved lines and reordered classes', () => {
    const baseline = toBaseline(page(raw))
    expect(newFindings(page(`<p>New</p>\n\n<a class="mb-3 btn">A</a>`), baseline)).toEqual([])
  })

  it('fails when the same mistake is made again', () => {
    const again = newFindings(page(`${raw}${raw}`), toBaseline(page(raw)))
    expect(again).toHaveLength(2)
    expect(again[0]?.known).toBe(1)
  })

  it('shrinks to what is left, and only for the files that were checked', () => {
    const baseline = toBaseline(page(`${raw}${raw}`))
    expect(shrinkBaseline(baseline, page(raw))).toEqual(toBaseline(page(raw)))
    expect(shrinkBaseline(baseline, [])).toEqual({})
    expect(shrinkBaseline(baseline, [], ['preview/pages/b.astro'])).toEqual(baseline)
    expect(shrinkBaseline(toBaseline(page(raw)), page(`${raw}${raw}`))).toEqual(toBaseline(page(raw)))
  })
})

describe('files', () => {
  let root = ''
  afterEach(() => root && rmSync(root, { recursive: true, force: true }))

  it('covers only the folders DESIGN.md lists', () => {
    expect(checkedPath('/repo/preview/pages/a.astro', '/repo', system)).toBe('preview/pages/a.astro')
    expect(checkedPath('/repo/shared/ui/Button.astro', '/repo', system)).toBeNull()
    expect(checkedPath('/repo/preview/pages/a.ts', '/repo', system)).toBeNull()
    expect(checkedPath('/other/preview/pages/a.astro', '/repo', system)).toBeNull()
  })

  it('fails on a folder that moved', () => {
    root = mkdtempSync(join(tmpdir(), 'design-rules-'))
    const file = join(root, 'preview/pages/a.astro')
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, '')
    expect(() => listFiles(root, system)).toThrow('shared/components')
    expect(listFiles(root, { checkedFolders: ['preview/pages'] })).toEqual(['preview/pages/a.astro'])
  })
})
