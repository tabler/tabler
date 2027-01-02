// The rules behind `pnpm run check:design-rules`. Nothing here names a token, a
// component or a class: the tokens and the class policy come from DESIGN.md, the
// rules of each component from its `<name>.meta.ts` file in shared/ui.
import { existsSync, globSync, readFileSync } from 'node:fs'
import { join, posix, relative, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import astro from 'eslint-plugin-astro'
import tseslint from 'typescript-eslint'
import { parse as parseYaml } from 'yaml'
import type { ComponentMeta } from '../shared/lib/component-meta.ts'

export interface DesignSystem {
  /** the folder of the reusable components */
  componentFolder: string
  /** folders whose calls are checked */
  checkedFolders: string[]
  allowedClasses: string[]
  allowedStyles: string[]
  /** custom property names without the `--tblr-` prefix */
  tokens: Set<string>
  /** custom properties of one component that markup may read; not tokens */
  componentProperties: string[]
  /** folders where raw colors are content */
  rawColorFolders: string[]
  /** old token → the role that replaced it */
  deprecated: Record<string, string>
  /** color role → its values in light and dark mode */
  roles: Map<string, string[]>
  /** path inside the component folder, without `.astro` → metadata */
  components: Map<string, ComponentMeta>
  /** path → the element a component renders, for those with an `as` prop */
  tags?: Map<string, ComponentTag>
  /** path → the props that change how a component looks or behaves, for the messages */
  props?: Map<string, string[]>
}

export interface ComponentTag {
  /** the element rendered without `as` */
  default: string
  /** the elements `as` accepts; `any` for an `HTMLTag` */
  accepts: string[] | 'any'
}

/** What the `as` prop of a component accepts, read from its source; undefined without one, or when `as` sets an element inside it */
export function componentTag(source: string): ComponentTag | undefined {
  const [, frontmatter = '', ...rest] = source.split(/^---$/m)
  const prop = /\bas\?:\s*([^\n]+)/.exec(frontmatter)
  const fallback = /\bas:\s*(\w+)\s*=\s*'([a-z][a-z0-9]*)'/.exec(frontmatter)
  const root = /<([A-Za-z][\w.]*)/.exec(rest.join('---').replace(/<!--[\s\S]*?-->/g, ''))
  if (!prop || !fallback?.[2] || root?.[1] !== fallback[1]) return undefined
  const literals = [...(prop[1] ?? '').matchAll(/'([a-z][a-z0-9]*)'/g)].map((match) => match[1] ?? '')
  return { default: fallback[2], accepts: literals.length > 0 ? literals : 'any' }
}

// Every component takes these, and none of them replaces a class
const COMMON_PROPS = ['class', 'id', 'href', 'type']

/** The names in the `Props` of a component, read from its source */
export function componentProps(source: string): string[] {
  const [, frontmatter = ''] = source.split(/^---$/m)
  const body = /\binterface Props\b[^{]*\{\n([\s\S]*?)^\}/m.exec(frontmatter)?.[1] ?? /\btype Props = [^{]*\{\n([\s\S]*?)^\}/m.exec(frontmatter)?.[1] ?? ''
  return [...body.matchAll(/^ {2}(\w+)\??:/gm)].map((match) => match[1] ?? '').filter((name) => !COMMON_PROPS.includes(name))
}

/** The fix for `<name class="…">` written in place of a component */
export function rawElementFix(name: string, component: string, tag: ComponentTag | undefined): string {
  if (!tag || name === tag.default) return `Use <${component}>`
  if (tag.accepts === 'any' || tag.accepts.includes(name)) return `Use <${component} as="${name}">`
  return `Use <${component}> inside or around the <${name}>, because ${component} has no as="${name}"`
}

export interface Finding {
  file: string
  line: number
  rule: string
  /** what the baseline counts: stable when lines move or classes are reordered */
  text: string
  message: string
}

/** file → rule → offending text → how many are known */
export type DesignBaseline = Record<string, Record<string, Record<string, number>>>

const toPosix = (path: string) => path.split(sep).join('/')

// ── Reading the system ──────────────────────────────────────────────────────

const codes = (text: string): string[] => [...text.matchAll(/`([^`]+)`/g)].map((match) => match[1] ?? '')

function required<T>(value: T | undefined, what: string): T {
  if (value === undefined || (Array.isArray(value) && value.length === 0)) throw new Error(`DESIGN.md: ${what} is missing.`)
  return value
}

export function parseDesign(source: string): Omit<DesignSystem, 'components'> {
  const [, frontMatter = '', body = ''] = source.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? []
  const data = parseYaml(frontMatter) as { colors: Record<string, unknown>; rounded?: object; spacing?: object; shadows?: object; deprecated?: Record<string, string> }
  if (!data?.colors) throw new Error('DESIGN.md: the token values are missing.')

  const section = required(body.split('\n## Components\n')[1]?.split('\n## ')[0], 'the Components section')
  const [intro = '', ...parts] = section.split('\n### ')
  const part = (title: string) =>
    required(
      parts.find((text) => text.startsWith(title)),
      `"${title}" in the Components section`,
    )
  const policy = part('What a caller may add')
  const list = (label: string, text = policy) => codes(required(text.match(new RegExp(`^- ${label}: (.*)$`, 'm'))?.[1], `the "${label}" line`))
  const [checked = '', rawColors = ''] = part('Where this is checked').split('raw colors are not checked in:')
  const folders = (text: string, what: string) =>
    required(
      [...text.matchAll(/^- `([^`]+)`$/gm)].map((match) => match[1] ?? ''),
      what,
    )

  const { light = {}, dark = {}, ...primitives } = data.colors as Record<string, string> & { light?: Record<string, string>; dark?: Record<string, string> }
  const value = (text: string | undefined) => text?.replace(/^\{colors\.([\w-]+)\}$/, (_, name: string) => primitives[name] ?? '') ?? ''
  const radius = Object.keys(data.rounded ?? {}).map((step) => (step === 'md' ? 'border-radius' : `border-radius-${step}`))

  return {
    componentFolder: required(codes(intro.match(/^- `.*`$/m)?.[0] ?? '')[0], 'the component folder'),
    checkedFolders: folders(checked, 'the list of checked folders'),
    componentProperties: list('Component properties', checked),
    rawColorFolders: folders(rawColors, 'the list of folders with raw colors'),
    allowedClasses: list('Classes'),
    allowedStyles: list('Styles'),
    tokens: new Set([...Object.keys(primitives), ...Object.keys(light), ...radius, ...Object.keys(data.spacing ?? {}).map((step) => `spacer-${step}`), ...Object.keys(data.shadows ?? {})]),
    deprecated: data.deprecated ?? {},
    roles: new Map(Object.keys(light).map((role) => [role, [value(light[role]), value(dark[role])]])),
  }
}

export async function loadDesignSystem(root: string): Promise<DesignSystem> {
  const design = parseDesign(readFileSync(join(root, 'DESIGN.md'), 'utf8'))
  const folder = join(root, design.componentFolder)
  const components = new Map<string, ComponentMeta>()
  const tags = new Map<string, ComponentTag>()
  const props = new Map<string, string[]>()
  for (const file of globSync('**/*.meta.ts', { cwd: folder }).sort()) {
    const exported = Object.values((await import(pathToFileURL(join(folder, file)).href)) as Record<string, unknown>)
    const meta = exported.find((item): item is ComponentMeta => typeof item === 'object' && item !== null && 'component' in item && 'whenNotToUse' in item)
    if (!meta) throw new Error(`${design.componentFolder}/${file} exports no component metadata.`)
    const path = toPosix(file).replace(/\.meta\.ts$/, '')
    components.set(path, meta)
    const astroFile = join(folder, `${path}.astro`)
    const source = existsSync(astroFile) ? readFileSync(astroFile, 'utf8') : ''
    const tag = componentTag(source)
    if (tag) tags.set(path, tag)
    props.set(path, componentProps(source))
  }
  if (components.size === 0) throw new Error(`No *.meta.ts file in ${design.componentFolder}.`)
  return { ...design, components, tags, props }
}

// ── Colors ──────────────────────────────────────────────────────────────────

type Oklch = [lightness: number, chroma: number, hue: number]

/** Opaque hex, `rgb()` and `oklch()` only. Anything else gets no suggestion. */
export function toOklch(color: string): Oklch | null {
  const oklch = color.match(/^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?\s*\)$/i)
  if (oklch) return [Number(oklch[1]) / (oklch[2] ? 100 : 1), Number(oklch[3]), Number(oklch[4])]

  const hex = color.match(/^#([\da-f]{3}|[\da-f]{6})$/i)?.[1]
  const rgb = color.match(/^rgb\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)\s*\)$/i)
  const channels = hex ? (hex.length === 3 ? [...hex].map((digit) => parseInt(digit + digit, 16)) : [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16))) : rgb?.slice(1).map(Number)
  if (!channels) return null

  const [r = 0, g = 0, b = 0] = channels.map((channel) => channel / 255).map((channel) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4))
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(a, bb), ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360]
}

/** The threshold the tokens were merged with: 0.02 in lightness and chroma, 10° in hue. */
function sameColor([l1, c1, h1]: Oklch, [l2, c2, h2]: Oklch): boolean {
  const hue = Math.abs(h1 - h2)
  return Math.abs(l1 - l2) <= 0.02 && Math.abs(c1 - c2) <= 0.02 && ((c1 < 0.02 && c2 < 0.02) || Math.min(hue, 360 - hue) <= 10)
}

export function rolesFor(color: string, system: Pick<DesignSystem, 'roles'>): string[] {
  const wanted = toOklch(color)
  if (!wanted) return []
  return [...system.roles].flatMap(([role, values]) =>
    values.some((value) => {
      const known = toOklch(value)
      return known !== null && sameColor(wanted, known)
    })
      ? [role]
      : [],
  )
}

// ── Reading a page ──────────────────────────────────────────────────────────

/** A node of the tree astro-eslint-parser returns. */
interface Node {
  type: string
  range: [number, number]
  [key: string]: unknown
}

interface Attribute {
  name: string
  /** every string the value can be; '' when it has none, as in `<Card block>` */
  strings: string[]
  /** the value when it is one plain string */
  literal: string | undefined
}

interface Element {
  name: string
  offset: number
  /** where the opening tag ends */
  end: number
  attributes: Attribute[]
  /** the text between the tags when there is nothing else */
  text: string | undefined
  /** indexes of the elements around this one, outermost first */
  ancestors: number[]
}

type Parser = { parseForESLint(code: string, options: object): { ast: Node } }

const parser = (astro.configs.base as { languageOptions?: { parser?: unknown } }[]).find((config) => config.languageOptions?.parser)?.languageOptions?.parser as Parser

const isNode = (value: unknown): value is Node => typeof value === 'object' && value !== null && typeof (value as Node).type === 'string'

// A name built around an expression, as in `bg-${color}`, is not a name anyone can check.
const HOLE = '\0'

/** What the names in a file stand for, so that `class={extra}` can be read like `class="p-5"` */
interface Scope {
  /** `const extra = 'p-5'` */
  constants: Map<string, Node[]>
  /** `{ title: 'A', class: 'p-5' }`, for `item.class` */
  properties: Map<string, Node[]>
}

const push = (map: Map<string, Node[]>, name: string, node: Node) => map.set(name, [...(map.get(name) ?? []), node])

/**
 * Every string a value can be. With a scope it also follows a name to the constant or the object property it comes
 * from. A name from `Astro.props` leads nowhere: the caller of that component is the one who writes the class.
 */
function stringsOf(value: unknown, scope?: Scope, seen: Node[] = []): string[] {
  if (!isNode(value) || seen.includes(value)) return []
  const read = (inner: unknown) => stringsOf(inner, scope, [...seen, value])
  switch (value.type) {
    case 'Identifier':
      return (scope?.constants.get(value.name as string) ?? []).flatMap(read)
    case 'MemberExpression':
      return value.computed ? [] : (scope?.properties.get((value.property as Node).name as string) ?? []).flatMap(read)
    case 'CallExpression': {
      // ['a', on && 'b'].filter(Boolean).join(' ')
      const callee = value.callee as Node
      const method = callee.type === 'MemberExpression' ? ((callee.property as Node).name as string) : ''
      return scope && ['filter', 'join', 'trim'].includes(method) ? read(callee.object) : []
    }
    case 'Literal':
      return typeof value.value === 'string' ? [value.value] : []
    case 'TemplateLiteral': {
      const quasis = (value.quasis as Node[]).map((quasi) => (quasi.value as { cooked: string }).cooked)
      const own = quasis.join(HOLE)
      // `card ${active ? 'is-on' : ''}`: a whole word of its own. `bg-${a ? 'x' : 'y'}`: the end of a word.
      const inner = (value.expressions as Node[]).flatMap((expression, i) => read(expression).filter((text) => /^\s/.test(text) || /(^|\s)$/.test(quasis[i] ?? '')))
      return [own, ...inner]
    }
    case 'JSXExpressionContainer':
    case 'TSAsExpression':
    case 'TSNonNullExpression':
    case 'TSSatisfiesExpression':
      return read(value.expression)
    case 'ConditionalExpression':
      return [...read(value.consequent), ...read(value.alternate)]
    case 'LogicalExpression':
      return [...(value.operator === '&&' ? [] : read(value.left)), ...read(value.right)]
    case 'ArrayExpression':
      return (value.elements as unknown[]).flatMap(read)
    case 'ObjectExpression':
      // class:list={{ active: isActive }}
      return (value.properties as Node[]).flatMap((property) => {
        const key = property.key as Node | undefined
        return key?.type === 'Identifier' && !property.computed ? [key.name as string] : read(key)
      })
    default:
      return []
  }
}

const attributeName = (name: Node): string => (name.type === 'JSXNamespacedName' ? `${attributeName(name.namespace as Node)}:${attributeName(name.name as Node)}` : (name.name as string))

/** The objects a spread can be: `{...{ class: 'p-5' }}`, `{...(on ? { class: 'p-5' } : {})}`, `{...extra}` */
function objectsOf(value: unknown, scope: Scope, seen: Node[] = []): Node[] {
  if (!isNode(value) || seen.includes(value)) return []
  const read = (inner: unknown) => objectsOf(inner, scope, [...seen, value])
  switch (value.type) {
    case 'ObjectExpression':
      return [value]
    case 'Identifier':
      return (scope.constants.get(value.name as string) ?? []).flatMap(read)
    case 'TSAsExpression':
    case 'TSSatisfiesExpression':
      return read(value.expression)
    case 'ConditionalExpression':
      return [...read(value.consequent), ...read(value.alternate)]
    case 'LogicalExpression':
      return [...read(value.left), ...read(value.right)]
    default:
      return []
  }
}

const isClass = (name: string) => name === 'class' || name === 'class:list'

function readAttributes(attribute: Node, scope: Scope): Attribute[] {
  if (attribute.type === 'JSXSpreadAttribute') {
    const properties = objectsOf(attribute.argument, scope).flatMap((object) => (object.properties as Node[]).filter((property) => property.type === 'Property' && !property.computed))
    return properties.flatMap((property) => {
      const key = property.key as Node
      return (key.name ?? key.value) === 'class' ? [{ name: 'class', strings: stringsOf(property.value, scope), literal: undefined }] : []
    })
  }
  if (!isNode(attribute.name)) return []
  const name = attributeName(attribute.name)
  const value = attribute.value as Node | null
  const inner = value?.type === 'JSXExpressionContainer' ? (value.expression as Node) : value
  return [{ name, strings: stringsOf(value, isClass(name) ? scope : undefined), literal: inner?.type === 'Literal' && typeof inner.value === 'string' ? inner.value : undefined }]
}

function readElement(node: Node, scope: Scope): Element | null {
  const opening = node.openingElement as Node
  const name = opening.name as Node
  if (name.type !== 'JSXIdentifier') return null
  const children = (node.children as Node[]).filter((child) => child.type !== 'JSXText' || String(child.value).trim() !== '')
  const only = children.length === 1 ? children[0] : undefined
  return {
    name: name.name as string,
    offset: opening.range[0],
    end: opening.range[1],
    attributes: (opening.attributes as Node[]).flatMap((attribute) => readAttributes(attribute, scope)),
    text: only && (only.type === 'JSXText' || only.type === 'AstroRawText') ? String(only.value).replace(/\s+/g, ' ').trim() : undefined,
    ancestors: [],
  }
}

interface Page {
  elements: Element[]
  /** local name of an import → the file it comes from */
  imports: Map<string, string>
}

function parsePage(file: string, code: string): Node {
  try {
    return parser.parseForESLint(code, { parser: tseslint.parser, sourceType: 'module', ecmaVersion: 'latest', range: true, loc: true }).ast
  } catch (error) {
    const { message, lineNumber = 1 } = error as Error & { lineNumber?: number }
    throw new Error(`${file}:${lineNumber} syntax ${message}. The file cannot be read, so nothing in it was checked.`, { cause: error })
  }
}

const childrenOf = (node: Node) => Object.keys(node).flatMap((key) => (key === 'parent' || key === 'tokens' || key === 'comments' ? [] : [node[key]]))

function readScope(ast: Node): Scope {
  const scope: Scope = { constants: new Map(), properties: new Map() }
  const visit = (value: unknown): void => {
    if (Array.isArray(value)) return value.forEach(visit)
    if (!isNode(value)) return
    const name = (value.type === 'VariableDeclarator' ? value.id : value.type === 'Property' && !value.computed ? value.key : undefined) as Node | undefined
    if (value.type === 'VariableDeclarator' && name?.type === 'Identifier' && isNode(value.init)) push(scope.constants, name.name as string, value.init)
    if (value.type === 'Property' && name?.type === 'Identifier' && isNode(value.value)) push(scope.properties, name.name as string, value.value)
    childrenOf(value).forEach(visit)
  }
  visit(ast)
  return scope
}

function readPage(file: string, code: string): Page {
  const page: Page = { elements: [], imports: new Map() }
  const ast = parsePage(file, code)
  const scope = readScope(ast)
  const visit = (value: unknown, ancestors: number[] = []): void => {
    if (Array.isArray(value)) return value.forEach((item) => visit(item, ancestors))
    if (!isNode(value)) return
    if (value.type === 'ImportDeclaration') {
      const local = (value.specifiers as Node[]).find((specifier) => specifier.type === 'ImportDefaultSpecifier')?.local as Node | undefined
      if (local) page.imports.set(local.name as string, (value.source as Node).value as string)
    }
    let inner = ancestors
    if (value.type === 'JSXElement') {
      const element = readElement(value, scope)
      if (element) {
        element.ancestors = ancestors
        inner = [...ancestors, page.elements.push(element) - 1]
      }
    }
    for (const child of childrenOf(value)) visit(child, inner)
  }
  visit(ast)
  return page
}

/** `@ui/Card.astro` and `../ui/Card.astro` are the same component, under any local name. */
function componentPath(source: string, file: string, folder: string): string | null {
  if (!source.endsWith('.astro')) return null
  const alias = source.replace(/^@ui\//, `${folder}/`).replace(/^@shared\//, 'shared/')
  const path = alias.startsWith('.') ? posix.join(posix.dirname(file), alias) : alias
  return path.startsWith(`${folder}/`) ? path.slice(folder.length + 1, -'.astro'.length) : null
}

// ── The rules ───────────────────────────────────────────────────────────────

// A variant prefix does not change what a class is for: `md:col-6` places a
// component just as `col-6` does, so it is allowed wherever `col-*` is. `2xl` is the
// 2.0 name of the largest breakpoint and `xxl` its alias (`.agents/rules/v2.mdc`).
const withoutVariant = (name: string) => name.replace(/^(?:sm|md|lg|xl|2xl|xxl|print|hover):/, '')

const matches = (name: string, patterns: readonly string[]) => {
  const bare = withoutVariant(name)
  return patterns.some((pattern) => (pattern.endsWith('*') ? bare.startsWith(pattern.slice(0, -1)) : bare === pattern))
}

const words = (strings: string[]) => strings.flatMap((text) => text.split(/\s+/)).filter((word) => word && !word.includes(HOLE))

/**
 * A view is what a person sees at one time: a card, a dialog, a side panel or a tab. A limit such as one primary
 * button counts per view, so a page of separate demo cards is not one long form. Outside them it counts per file.
 */
const VIEW_COMPONENTS = ['Card', 'Dialog', 'Drawer', 'TabPane']
const VIEW_CLASSES = ['card', 'dialog', 'drawer', 'tab-pane']

const COLOR = /#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})\b|\b(?:rgb|hsl|oklch)a?\([^)]*\)/gi

// {/* design-rules-allow too-many: why this element may break the rule */}
const EXCEPTION = /\{\/\*\s*design-rules-allow\b([\s\S]*?)\*\/\}\s*/g

const advice = ({ why, instead }: ComponentMeta['whenNotToUse'][number]) => `${why} Instead: ${instead}.`

/**
 * What the metadata says about a class it names as `class="…"`, also when DESIGN.md lets every caller add it. A case
 * that says "inside `Parent`" counts only there. `md:w-100` is not `w-100`: no prop covers one breakpoint.
 */
function refusalFor(meta: ComponentMeta, name: string, parents: string[]): string | undefined {
  const entry = meta.whenNotToUse.find(({ when }) => {
    const named = [...when.matchAll(/`class="([^"`]*)"`/g)].flatMap((match) => (match[1] ?? '').split(/\s+/))
    const parent = /\binside `(\w+)`/.exec(when)?.[1]
    return named.includes(name) && (!parent || parents.includes(parent))
  })
  return entry && advice(entry)
}

/** The reason and the fix the metadata gives for a class, when one of its cases names the class. */
function adviceFor(meta: ComponentMeta, name: string): string | undefined {
  const entry = meta.whenNotToUse.find(({ when }) =>
    matches(
      name,
      codes(when).flatMap((code) => code.replace(/^class="(.*)"$/, '$1').split(/\s+/)),
    ),
  )
  return entry && advice(entry)
}

export function checkSource(file: string, code: string, system: DesignSystem): Finding[] {
  const findings: Finding[] = []
  const lineAt = (offset: number) => code.slice(0, offset).split('\n').length
  const { elements, imports } = readPage(file, code)

  // An exception covers one rule on the element right after the comment
  const exceptions = [...code.matchAll(EXCEPTION)].map((match) => {
    const [comment, content = ''] = match
    // Without the colon there is no reason, and the comment is reported below
    const [rule = '', ...rest] = content.split(':')
    const reason = rest.join(':').trim()
    return { offset: match.index, rule: rule.trim(), reason, element: elements.find(({ offset }) => offset === match.index + comment.length), used: false }
  })
  const exceptionFor = (offset: number, rule: string) => exceptions.find((item) => item.rule === rule && item.reason && item.element && offset >= item.element.offset && offset < item.element.end)
  const report = (offset: number, rule: string, text: string, message: string) => {
    const exception = exceptionFor(offset, rule)
    if (exception) exception.used = true
    else findings.push({ file, line: lineAt(offset), rule, text, message })
  }

  const owners = new Map([...system.components].flatMap(([path, meta]) => (meta.replaces ?? []).map((selector) => [selector.slice(1), { path, meta }] as const)))
  const perView = new Map<string, { meta: ComponentMeta; offsets: number[] }>()
  const isView = ({ name, attributes }: Element) => {
    if (VIEW_COMPONENTS.includes(posix.basename(imports.get(name) ?? '', '.astro'))) return true
    const classes = words(attributes.filter((item) => item.name === 'class' || item.name === 'class:list').flatMap((item) => item.strings))
    return classes.some((item) => VIEW_CLASSES.includes(item))
  }
  const viewOf = (element: Element) => [...element.ancestors].reverse().find((index) => isView(elements[index])) ?? -1

  const propsOf = (path: string | null, { component }: ComponentMeta) => {
    const props = system.props?.get(path ?? '') ?? []
    return props.length > 0 ? `a prop of ${component} (${props.join(', ')})` : `a prop of ${component}`
  }

  const rawColorsAllowed = system.rawColorFolders.some((folder) => file.startsWith(`${folder}/`))
  const reportColors = (offset: number, text: string) => {
    if (rawColorsAllowed) return
    for (const [color] of text.matchAll(COLOR)) {
      const roles = rolesFor(color, system)
      const fix = roles.length === 1 ? `It matches ${roles[0]}: use var(--tblr-${roles[0]}).` : roles.length > 1 ? `It matches ${roles.join(', ')}: choose by the job described in DESIGN.md.` : 'Use a role from DESIGN.md.'
      report(offset, 'raw-color', color, `${color} is not a token. ${fix}`)
    }
  }

  for (const element of elements) {
    const { name, offset, attributes, text } = element
    const find = (attribute: string) => attributes.find((item) => item.name === attribute)
    const classes = [...new Set(words([...(find('class')?.strings ?? []), ...(find('class:list')?.strings ?? [])]))]
    const path = componentPath(imports.get(name) ?? '', file, system.componentFolder)
    const meta = path === null ? undefined : system.components.get(path)

    // Tokens
    const old = Object.keys(system.deprecated)
    const deprecatedClass = (item: string) => old.find((token) => new RegExp(`^(?:fg(?:-contrast|-emphasis)?|bg|border|link)-${token}$`).test(item))
    for (const item of classes) {
      const token = deprecatedClass(item)
      if (token) report(offset, 'deprecated-token', item, `\`${item}\` uses the old token ${token}. Use \`${item.replace(token, system.deprecated[token] ?? '')}\`.`)
    }
    for (const token of new Set(words(find('color')?.strings ?? []).filter((item) => old.includes(item)))) {
      report(offset, 'deprecated-token', `color=${token}`, `\`color="${token}"\` uses an old token. Use \`color="${system.deprecated[token]}"\`.`)
    }
    for (const attribute of attributes) {
      if (attribute.name === 'style' || (!attribute.name.startsWith('data-') && /(?:^|-)(?:color|fill|stroke)$|^(?:color|background)[A-Z]|Color$/.test(attribute.name))) {
        for (const value of attribute.strings) reportColors(offset, value)
      }
    }
    if (name === 'style' && text) reportColors(offset, text)

    // Hand-written components
    if (/^[a-z]/.test(name)) {
      for (const item of classes) {
        const owner = owners.get(item)
        if (owner) report(offset, 'raw-element', `${name}.${item}`, `<${name} class="${item}"> writes ${owner.meta.component} by hand. ${rawElementFix(name, owner.meta.component, system.tags?.get(owner.path))} from ${system.componentFolder}/${owner.path}.astro, for example ${owner.meta.example}`)
      }
    }
    if (!meta) continue

    // What a caller adds to a component
    const parents = element.ancestors.map((index) => posix.basename(imports.get(elements[index]?.name ?? '') ?? '', '.astro'))
    for (const item of classes) {
      if (deprecatedClass(item)) continue
      const refusal = refusalFor(meta, item, parents)
      if (!refusal && (matches(item, system.allowedClasses) || matches(item, meta.allowedClasses ?? []))) continue
      const fix = refusal ?? adviceFor(meta, item) ?? `A caller only places a component. ${system.props?.get(path ?? '')?.length === 0 ? `${meta.component} has no prop for its look: put` : `Use ${propsOf(path, meta)}, or put`} the class on an element around or inside it.`
      report(offset, 'component-class', `${meta.component}.${item}`, `\`${item}\` is not allowed on <${name}>. ${fix}`)
    }
    const styles = (find('style')?.strings ?? []).flatMap((style) => style.split(';')).map((declaration) => declaration.split(':')[0]?.trim() ?? '')
    for (const key of styles) {
      // A component can have a prop called `style` that is not css
      if (!key || key.includes(HOLE) || !find('style')?.strings.some((style) => style.includes(':'))) continue
      if (matches(key, system.allowedStyles) || matches(key, meta.allowedStyles ?? [])) continue
      report(offset, 'component-style', `${meta.component}.${key}`, `The style \`${key}\` is not allowed on <${name}>. Use ${propsOf(path, meta)}, or one of these styles: ${[...system.allowedStyles, ...(meta.allowedStyles ?? [])].join(', ')}.`)
    }

    // Limits
    const label = find('text')?.literal ?? text
    const max = meta.limits?.maxLabelChars
    if (max !== undefined && label !== undefined && [...label].length > max) {
      report(offset, 'label-length', `${meta.component}: ${label}`, `The label "${label}" has ${[...label].length} characters. Shorten it to ${max}.`)
    }
    const limit = meta.limits?.maxPerView
    if (limit && find(limit.prop)?.literal === limit.value) {
      const key = `${meta.component} ${viewOf(element)}`
      const known = perView.get(key) ?? { meta, offsets: [] }
      known.offsets.push(offset)
      perView.set(key, known)
    }
  }

  for (const { meta, offsets } of perView.values()) {
    const { prop, value, max } = meta.limits?.maxPerView ?? { prop: '', value: '', max: Infinity }
    if (offsets.length <= max) continue
    // An allowed one does not count, wherever it stands in the view
    const allowed = offsets.filter((offset) => exceptionFor(offset, 'too-many'))
    const counted = offsets.filter((offset) => !allowed.includes(offset))
    for (const offset of [...allowed, ...counted.slice(max)]) {
      report(offset, 'too-many', `${meta.component} ${prop}=${value}`, `${offsets.length} <${meta.component} ${prop}="${value}"> in one view (a card, a dialog, a side panel, a tab, or the file outside them). Keep ${max}, the one for the main action.`)
    }
  }

  for (const match of code.matchAll(/var\(--tblr-([\w-]+)(\$\{)?/g)) {
    const [, token = '', hole] = match
    if (hole || system.tokens.has(token) || system.componentProperties.includes(token)) continue
    const role = system.deprecated[token]
    if (role) report(match.index, 'deprecated-token', `--tblr-${token}`, `\`--tblr-${token}\` is an old token. Use \`--tblr-${role}\`.`)
    else report(match.index, 'unknown-token', `--tblr-${token}`, `\`--tblr-${token}\` is not in DESIGN.md. Choose a token from there by its job.`)
  }

  for (const { offset, rule, reason, used } of exceptions) {
    if (!rule || !reason) report(offset, 'exception', rule, 'An exception names the rule and the reason: {/* design-rules-allow <rule>: <reason> */}.')
    else if (!used) report(offset, 'exception', rule, `Nothing after this comment breaks the rule ${rule}. Delete the comment, or move it right above the element it is for.`)
  }

  return findings.sort((a, b) => a.line - b.line)
}

// ── Files and baseline ──────────────────────────────────────────────────────

/** The path from the root of the repo, or null for a file the rules do not cover. */
export function checkedPath(file: string, root: string, system: Pick<DesignSystem, 'checkedFolders'>): string | null {
  const path = toPosix(relative(root, resolve(root, file)))
  return path.endsWith('.astro') && system.checkedFolders.some((folder) => path.startsWith(`${folder}/`)) ? path : null
}

export function checkFiles(files: string[], root: string, system: DesignSystem): Finding[] {
  return files.filter((file) => existsSync(join(root, file))).flatMap((file) => checkSource(file, readFileSync(join(root, file), 'utf8'), system))
}

export function listFiles(root: string, system: Pick<DesignSystem, 'checkedFolders'>): string[] {
  const files = system.checkedFolders.flatMap((folder) => {
    const found = globSync('**/*.astro', { cwd: join(root, folder) }).map((file) => `${folder}/${toPosix(file)}`)
    // An empty folder means it moved. Passing would look like "nothing to report".
    if (found.length === 0) throw new Error(`DESIGN.md lists ${folder}, but it holds no .astro file.`)
    return found
  })
  return files.sort()
}

export function toBaseline(findings: Finding[]): DesignBaseline {
  const counts = new Map<string, number>()
  for (const { file, rule, text } of findings) {
    const key = JSON.stringify([file, rule, text])
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  const baseline: DesignBaseline = {}
  for (const key of [...counts.keys()].sort()) {
    const [file, rule, text] = JSON.parse(key) as [string, string, string]
    ;((baseline[file] ??= {})[rule] ??= {})[text] = counts.get(key) ?? 0
  }
  return baseline
}

const known = (baseline: DesignBaseline, file: string, rule: string, text: string) => baseline[file]?.[rule]?.[text] ?? 0

/**
 * The findings whose count went up. Which of several equal ones is the new one
 * cannot be told, so all of them are returned, with the number already known.
 */
export function newFindings(findings: Finding[], baseline: DesignBaseline): (Finding & { known: number })[] {
  const found = toBaseline(findings)
  return findings.map((finding) => ({ ...finding, known: known(baseline, finding.file, finding.rule, finding.text) })).filter((finding) => known(found, finding.file, finding.rule, finding.text) > finding.known)
}

/** The baseline with every count lowered to what is still there. `files`: only these were checked. */
export function shrinkBaseline(baseline: DesignBaseline, findings: Finding[], files?: string[]): DesignBaseline {
  const found = toBaseline(findings)
  const result: DesignBaseline = {}
  for (const [file, rules] of Object.entries(baseline)) {
    for (const [rule, texts] of Object.entries(rules)) {
      for (const [text, count] of Object.entries(texts)) {
        const left = files && !files.includes(file) ? count : Math.min(count, known(found, file, rule, text))
        if (left > 0) ((result[file] ??= {})[rule] ??= {})[text] = left
      }
    }
  }
  return result
}

export const countBaseline = (baseline: DesignBaseline): number => Object.values(baseline).reduce((sum, rules) => sum + Object.values(rules).reduce((inner, texts) => inner + Object.values(texts).reduce((a, b) => a + b, 0), 0), 0)
