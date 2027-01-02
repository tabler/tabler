// The docs menu: the tree in shared/data/docs.json, and every question the docs
// site and the link gate ask about it. Readers get answers here instead of
// walking the tree themselves, so the rules below live once:
// - a page's neighbours are its siblings, never a page of another group
// - a group is expanded for its own page and its direct children only
// - a url is listed once, in its canonical form
//
// No astro imports: .build/check-docs-links.ts runs this under tsx.
import docs from '../data/docs.json'

export interface DocsMenuPage {
  title: string
  url: string
}

export interface DocsMenuGroup {
  title: string
  /** omitted for a group that only labels a set of pages, with no index page of its own */
  url?: string
  /** pages, or a nested group such as "Frameworks" under "Getting started" */
  children?: DocsMenuGroup[]
}

export interface DocsMenuSection {
  title: string
  children?: DocsMenuGroup[]
}

export interface DocsMenuHeading {
  title: string
  urls: string[]
}

export interface DocsMenu {
  /** The tree itself, for rendering the sidebar. */
  sections: DocsMenuSection[]
  /** Every page url, in reading order. */
  urls: string[]
  /** The title the menu gives a page, or undefined for a page it does not list. */
  titleOf(url: string): string | undefined
  /** The siblings before and after a page, or null for a page the menu does not list. */
  neighbours(url: string): { prev: DocsMenuPage | null; next: DocsMenuPage | null } | null
  /** Whether a group shows its children on the page at `url`. */
  isExpanded(group: DocsMenuGroup, url: string): boolean
  /**
   * The pages under one heading each: a group with children gets a heading of
   * its own ("Tabler UI — Components"), and so does a group nested in it. The
   * pages listed straight under a section share the section's.
   */
  headings(): DocsMenuHeading[]
}

/** Canonical docs url: leading slash, no trailing slash, the root stays "/". */
export function normalizeDocsUrl(url: string): string {
  const parts = url.split('/').filter(Boolean)
  return parts.length ? `/${parts.join('/')}` : '/'
}

const isInternal = (url: string | undefined): url is string => typeof url === 'string' && url.startsWith('/')

function build(sections: DocsMenuSection[]): DocsMenu {
  const titles = new Map<string, string>()
  const siblings = new Map<string, { list: DocsMenuGroup[]; index: number }>()

  const visit = (list: DocsMenuGroup[]) => {
    list.forEach((node, index) => {
      if (isInternal(node.url)) {
        if (normalizeDocsUrl(node.url) !== node.url) throw new Error(`Docs menu: "${node.url}" is not in its canonical form "${normalizeDocsUrl(node.url)}"`)
        if (titles.has(node.url)) throw new Error(`Docs menu: "${node.url}" is listed twice`)
        titles.set(node.url, node.title)
        siblings.set(node.url, { list, index })
      }
      if (node.children) visit(node.children)
    })
  }
  for (const section of sections) visit(section.children ?? [])

  const asPage = (node: DocsMenuGroup | undefined): DocsMenuPage | null => (node?.url ? { title: node.title, url: node.url } : null)
  const hasPages = (group: DocsMenuGroup) => Boolean(group.children?.length)
  const urlsOf = (groups: DocsMenuGroup[]) => groups.map((group) => group.url).filter(isInternal)
  /** A group's own heading, then one for every group nested in it. */
  const groupHeadings = (section: DocsMenuSection, group: DocsMenuGroup): DocsMenuHeading[] => {
    const children = group.children ?? []
    return [{ title: `${section.title} — ${group.title}`, urls: urlsOf([group, ...children.filter((child) => !hasPages(child))]) }, ...children.filter(hasPages).flatMap((child) => groupHeadings(section, child))]
  }

  return {
    sections,
    urls: [...titles.keys()],
    titleOf: (url) => titles.get(url),
    neighbours(url) {
      const found = siblings.get(url)
      if (!found) return null
      return { prev: asPage(found.list[found.index - 1]), next: asPage(found.list[found.index + 1]) }
    },
    // Not a prefix check: that would also expand "Getting started" on
    // /ui/getting-started/frameworks/* pages, which belong to another group.
    isExpanded: (group, url) => url === group.url || Boolean(group.children?.some((child) => child.url === url)),
    headings() {
      return sections.flatMap((section) => {
        const groups = section.children ?? []
        const loose = groups.filter((group) => !hasPages(group))
        return [...groups.filter(hasPages).flatMap((group) => groupHeadings(section, group)), { title: section.title, urls: urlsOf(loose) }].filter((heading) => heading.urls.length > 0)
      })
    },
  }
}

let shipped: DocsMenu | undefined

/** The docs menu. Throws when a url is listed twice or is not in its canonical form. */
export function docsMenu(sections?: DocsMenuSection[]): DocsMenu {
  if (sections) return build(sections)
  return (shipped ??= build(docs.menu))
}
