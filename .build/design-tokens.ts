// The token block of DESIGN.md: which custom properties are part of the design
// system, and the code that reads their values out of the compiled css.
//
// The Sass source stays the single source of truth (`!default` variables are
// public API). Reading the css rather than the Sass variables means the values
// here are the ones a browser gets, after every merge, override and cascade.
import postcss from 'postcss'
import { stringify } from 'yaml'

/** Primitives: scale names with no meaning of their own. */
export const PRIMITIVES = ['white', 'black', ...[50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].map((step) => `gray-${step}`), 'blue', 'azure', 'indigo', 'purple', 'pink', 'red', 'orange', 'yellow', 'lime', 'green', 'teal', 'cyan'] as const

/** Roles: names that say the job. Each one has a bullet in the prose of DESIGN.md. */
export const COLOR_ROLES = [
  'body-bg',
  'bg-surface',
  'bg-surface-secondary',
  'bg-surface-inverted',
  'fill-primary',
  'fill-secondary',
  'fill-tertiary',
  'fill-quaternary',
  'body-color',
  'secondary-color',
  'secondary',
  'tertiary',
  'text-inverted',
  'border-color',
  'primary',
  'success',
  'warning',
  'danger',
  'info',
  'hover-bg',
  'active-bg',
] as const

export const SHADOW_ROLES = ['shadow-card', 'shadow-dropdown', 'shadow-input', 'shadow-card-hover', 'shadow-border'] as const

export const RADIUS_ROLES = ['border-radius-xs', 'border-radius-sm', 'border-radius', 'border-radius-lg', 'border-radius-xl', 'border-radius-pill'] as const

/** Old name → the role to use instead. The old names still work. */
export const DEPRECATED: Record<string, string> = { muted: 'secondary' }

const RADIUS_SCALE = ['xs', 'sm', 'md', 'lg', 'xl', 'xxl', 'pill'] as const
const SPACING_SCALE = ['1', '2', '3', '4', '5', '6'] as const
const HEADINGS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const

type Mode = 'light' | 'dark'

/**
 * The custom properties declared on the root element, without the public
 * prefix. Later declarations win, as they do in the browser; anything inside an
 * at-rule (a breakpoint, print) is not the default value and is skipped.
 */
export function rootProperties(css: string, prefix = 'tblr-'): Map<string, string> {
  const properties = new Map<string, string>()

  postcss.parse(css).walkRules((rule) => {
    if (rule.parent?.type !== 'root' || !rule.selectors.includes(':root')) return

    rule.each((node) => {
      if (node.type !== 'decl' || !node.prop.startsWith(`--${prefix}`)) return
      properties.set(node.prop.slice(prefix.length + 2), node.value.replace(/\s+/g, ' ').trim())
    })
  })

  return properties
}

/** Splits the arguments of a css function at its top-level commas. */
export function splitArguments(text: string): string[] {
  const parts: string[] = []
  let depth = 0
  let start = 0

  for (let i = 0; i < text.length; i++) {
    if (text[i] === '(') depth++
    else if (text[i] === ')') depth--
    else if (text[i] === ',' && depth === 0) {
      parts.push(text.slice(start, i).trim())
      start = i + 1
    }
  }
  parts.push(text.slice(start).trim())

  return parts
}

/** Replaces every call of one css function, innermost calls of the same name last. */
function replaceCalls(value: string, name: string, replace: (args: string[]) => string): string {
  const open = `${name}(`
  const start = value.search(new RegExp(`(?<![\\w-])${name}\\(`))
  if (start === -1) return value

  let depth = 1
  let end = start + open.length
  while (end < value.length && depth > 0) {
    if (value[end] === '(') depth++
    else if (value[end] === ')') depth--
    end++
  }
  if (depth > 0) throw new Error(`design: unbalanced parentheses in \`${value}\``)

  const result = replace(splitArguments(value.slice(start + open.length, end - 1)))

  return replaceCalls(value.slice(0, start) + result + value.slice(end), name, replace)
}

const pickMode = (value: string, mode: Mode): string => replaceCalls(value, 'light-dark', ([light, dark]) => (mode === 'light' ? light : dark) ?? '')

/** The value of a property in one mode, with every `var()` followed to the end. */
export function resolveProperty(properties: Map<string, string>, name: string, mode: Mode, prefix = 'tblr-', seen: readonly string[] = []): string {
  const value = properties.get(name)
  if (value === undefined) throw new Error(`design: --${prefix}${name} is not defined on :root`)
  if (seen.includes(name)) throw new Error(`design: --${prefix}${name} refers to itself`)

  return replaceCalls(pickMode(value, mode), 'var', ([reference, ...fallback]) => {
    const target = reference?.replace(`--${prefix}`, '') ?? ''
    if (!properties.has(target) && fallback.length > 0) return pickMode(fallback.join(', '), mode)

    return resolveProperty(properties, target, mode, prefix, [...seen, name])
  })
}

/** `calc(8px * 1)` is what the radius scale compiles to at its default. */
const simplifyLength = (value: string): string => value.replace(/^calc\(([\d.]+(?:px|rem|em)) \* 1\)$/, '$1')

const milliseconds = (value: string): string => (/^[\d.]+s$/.test(value) ? `${Math.round(parseFloat(value) * 1000)}ms` : value)

/** The front matter of DESIGN.md, as yaml without the `---` lines. */
export function renderDesignTokens(css: string): string {
  const properties = rootProperties(css)
  const value = (name: string, mode: Mode = 'light'): string => resolveProperty(properties, name, mode)

  const primitives = Object.fromEntries(PRIMITIVES.map((name) => [name, value(name)]))
  // A neutral gray and a brand color can never be equal, so the value finds the primitive
  const primitiveOf = new Map(Object.entries(primitives).map(([name, color]) => [color, name]))
  const roles = (mode: Mode) =>
    Object.fromEntries(
      COLOR_ROLES.map((name) => {
        const color = value(name, mode)
        const primitive = primitiveOf.get(color)

        return [name, primitive ? `{colors.${primitive}}` : color]
      }),
    )

  const fontFamily = value('font-sans-serif')

  const tokens = {
    version: 'alpha',
    name: 'Tabler',
    description: 'A dense, neutral admin interface with one accent color.',
    colors: { ...primitives, light: roles('light'), dark: roles('dark') },
    typography: {
      body: { fontFamily, fontSize: value('body-font-size'), fontWeight: Number(value('body-font-weight')), lineHeight: Number(Number(value('body-line-height')).toFixed(4)) },
      ...Object.fromEntries(HEADINGS.map((name) => [name, { fontFamily, fontSize: value(`font-size-${name}`), fontWeight: Number(value('font-weight-headings')), lineHeight: value(`line-height-${name}`) }])),
    },
    rounded: Object.fromEntries(RADIUS_SCALE.map((name) => [name, simplifyLength(value(`border-radius-${name}`))])),
    spacing: Object.fromEntries(SPACING_SCALE.map((name) => [name, value(`spacer-${name}`)])),
    motion: {
      control: { duration: milliseconds(value('control-transition-duration')), timingFunction: value('control-transition-timing') },
    },
    // Not in the DESIGN.md spec, which has no key for either. Shadows keep their css reference.
    shadows: Object.fromEntries(SHADOW_ROLES.map((name) => [name, properties.get(name) ?? ''])),
    deprecated: DEPRECATED,
  }

  for (const [name, reference] of Object.entries(tokens.shadows)) {
    if (!reference) throw new Error(`design: --tblr-${name} is not defined on :root`)
  }
  for (const name of Object.keys(DEPRECATED)) {
    if (!properties.has(name)) throw new Error(`design: --tblr-${name} is listed as deprecated but no longer exists, delete it from DEPRECATED`)
  }

  return stringify(tokens, { lineWidth: 0 })
}

/** Splits a document into its front matter and the prose, or null without front matter. */
export function splitFrontMatter(document: string): { frontMatter: string; body: string } | null {
  const match = document.match(/^---\n([\s\S]*?\n)---\n([\s\S]*)$/)
  if (!match) return null

  return { frontMatter: match[1] ?? '', body: match[2] ?? '' }
}

/** Differences between the roles in the tokens and the bullets that describe them. */
export function roleDrift(body: string): { undescribed: string[]; unknown: string[] } {
  const described = [...body.matchAll(/^- \*\*([\w-]+)\*\*:/gm)].map((match) => match[1] ?? '')
  const roles: string[] = [...COLOR_ROLES, ...SHADOW_ROLES, ...RADIUS_ROLES]

  return {
    undescribed: roles.filter((role) => !described.includes(role)),
    unknown: described.filter((name) => !roles.includes(name)),
  }
}
