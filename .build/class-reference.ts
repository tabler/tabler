// The class reference of the docs, compared with the css that ships.
//
// A docs page lists the classes of its component in `classnames` front matter.
// The descriptions are hand-written, so the list drifts in two ways:
// - missing: a listed class that no stylesheet defines (a typo, a rename, a
//   class that never existed)
// - unlisted: a class the stylesheet defines under the component's name that
//   the page does not list (a class added to the scss and never documented)
//
// Nothing here reads files or runs sass: check-class-reference.ts collects the
// front matter and the css and prints what this returns.
import postcss from 'postcss'

export interface ClassReferencePage {
  /** The page, as the part of its path after docs/content/: `ui/components/alert` */
  page: string
  /** The `classnames` front matter: group → rows. Only `class` is read. */
  classnames: Record<string, { class: string }[]>
}

export interface ClassReferenceFinding {
  page: string
  class: string
}

export interface ClassReferenceDrift {
  /** Listed on the page, defined by no stylesheet. */
  missing: ClassReferenceFinding[]
  /** Defined under the name of the page's component, listed on no page. */
  unlisted: ClassReferenceFinding[]
}

// A class name in a selector, css escapes included: 2.0 writes a variant as a
// prefix, so `md:col-6` reaches the stylesheet as `.md\\:col-6`.
const ESCAPE = String.raw`\\[0-9a-fA-F]{1,6}[ \t\r\n\f]?|\\[^\n0-9a-fA-F]`
const CLASS_SELECTOR = new RegExp(String.raw`\.(-?(?:${ESCAPE}|[_a-zA-Z])(?:${ESCAPE}|[-\w])*)`, 'g')
const unescape = (ident: string): string => ident.replace(/\\([0-9a-fA-F]{1,6})[ \t\r\n\f]?|\\(.)/g, (_, hex: string | undefined, char: string | undefined) => (hex === undefined ? char! : String.fromCodePoint(parseInt(hex, 16))))

// `md-down:dialog-fullscreen` belongs to `dialog`: the variant prefix is not part of the component's name.
const withoutVariant = (cls: string): string => cls.replace(/^[a-z0-9-]+:/, '')

/** Every class a stylesheet has a rule for. Reads selectors only, so a `.svg` in a url() is not a class. */
export function definedClasses(css: string): Set<string> {
  const classes = new Set<string>()
  postcss.parse(css).walkRules((rule) => {
    // An attribute selector or a string can hold a dot that starts no class.
    const selector = rule.selector.replace(/\[[^\]]*\]/g, '').replace(/(["']).*?\1/g, '')
    for (const [, name] of selector.matchAll(CLASS_SELECTOR)) classes.add(unescape(name))
  })
  return classes
}

// `btn-{color}` stands for a family: the braces match any run of name characters.
function matcher(name: string): (cls: string) => boolean {
  if (!name.includes('{')) return (cls) => cls === name
  const pattern = new RegExp(`^${name.replace(/\{[\w-]+\}/g, '[\\w-]+')}$`)
  return (cls) => pattern.test(cls)
}

// A row can hold several classes that are used together (`d-inline-flex lh-1`).
const namesOf = (page: ClassReferencePage, group?: string): string[] =>
  Object.entries(page.classnames)
    .filter(([name]) => group === undefined || name === group)
    .flatMap(([, rows]) => rows.flatMap((row) => String(row.class).split(/\s+/).filter(Boolean)))

export function classReferenceDrift(pages: ClassReferencePage[], defined: Iterable<string>): ClassReferenceDrift {
  const definedList = [...new Set(defined)]
  const missing: ClassReferenceFinding[] = []
  const listed: ((cls: string) => boolean)[] = []

  for (const page of pages) {
    for (const name of namesOf(page)) {
      const matches = matcher(name)
      listed.push(matches)
      if (!definedList.some(matches)) missing.push({ page: page.page, class: name })
    }
  }

  // component class → the pages that document it as their component
  const owners = new Map<string, string[]>()
  for (const page of pages) {
    for (const name of namesOf(page, 'component')) {
      if (name.includes('{')) continue
      owners.set(name, [...(owners.get(name) ?? []), page.page])
    }
  }

  const unlisted: ClassReferenceFinding[] = []
  for (const cls of definedList) {
    if (listed.some((matches) => matches(cls))) continue
    // `card-stamp-icon` belongs to `card-stamp` when a page documents that, not to `card`.
    const bare = withoutVariant(cls)
    const owner = [...owners.keys()].filter((name) => bare.startsWith(`${name}-`) || (bare !== cls && bare === name)).sort((a, b) => b.length - a.length)[0]
    if (owner === undefined) continue
    for (const page of owners.get(owner)!) unlisted.push({ page, class: cls })
  }

  const byPage = (a: ClassReferenceFinding, b: ClassReferenceFinding) => a.page.localeCompare(b.page) || a.class.localeCompare(b.class)
  return { missing: missing.sort(byPage), unlisted: unlisted.sort(byPage) }
}
