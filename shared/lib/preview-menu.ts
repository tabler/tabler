// The preview menu: the tree in shared/data/menu.json, and which of its entries
// is the page being rendered. The navbar and the sidebar ask here instead of
// comparing key segments themselves, so the rules below live once:
// - a page is active in the menu when an entry has its url; the page does not
//   say so itself
// - a page can name another entry by its key (`extra.settings`), for a page
//   the menu does not list under its own address; a key the menu does not
//   have is an error, not a menu with nothing highlighted
// - a url is listed once
import menu from '../data/menu.json'
import { isExternal } from './url'

export interface PreviewMenuLink {
  title: string
  url?: string
  badge?: string | number
}

/** An entry of a dropdown: a link, or a group with one more level of links. */
export interface PreviewMenuEntry extends PreviewMenuLink {
  icon?: string
  color?: string
  /** key of the group of the parent item (`groups`) this entry is listed under */
  group?: string
  children?: Record<string, PreviewMenuLink>
}

/** A category of a dropdown: the entry that opens its submenu, and the entries the submenu lists. */
export interface PreviewMenuGroup {
  title: string
  /** splits the submenu into this many columns */
  columns?: number
}

/** A top-level item of the navbar. */
export interface PreviewMenuItem {
  'title': string
  'title-long'?: string
  'icon'?: string
  'url'?: string
  'badge'?: string | number
  'active'?: boolean
  'disabled'?: boolean
  'right'?: boolean
  'columns'?: number
  /** categories the children are sorted into, each with a submenu of its own; every child then names one in `group` */
  'groups'?: Record<string, PreviewMenuGroup>
  /** section label rendered before this item (sidebar only, needs the `sections` prop) */
  'section'?: string
  'children'?: Record<string, PreviewMenuEntry>
}

export type PreviewMenuData = Record<string, PreviewMenuItem>

export interface PreviewMenu {
  /** The top-level items with their keys, in menu order, for rendering. */
  items: [key: string, item: PreviewMenuItem][]
  /** The url of every entry that links to a page of the site, in menu order. */
  urls: string[]
  /** The key of the entry that links to a page (`base.alerts`), or undefined for a page the menu does not list. */
  keyOf(pathname: string): string | undefined
  /**
   * The keys from the top-level item down to the active entry: the entry
   * named by `key` when the page gives one, otherwise the entry with the
   * page's own address. Empty when the menu does not list the page.
   */
  activePath(page: { pathname: string; key?: string | undefined }): string[]
}

/**
 * One form for a menu url and for a page address: `alerts.html`, `/alerts` and
 * `/alerts/` are the same page, and so are `index.html` and `/`.
 */
export function normalizePreviewUrl(url: string): string {
  const path = url
    .replace(/[?#].*$/, '')
    .replace(/^\.?\//, '')
    .replace(/\/$/, '')
    .replace(/\.html$/, '')
    .replace(/(^|\/)index$/, '')
    .replace(/\/$/, '')
  return path || 'index'
}

const isPage = (url: string | undefined): url is string => typeof url === 'string' && url !== '#' && !isExternal(url)

type Node = { url?: string; children?: Record<string, Node> }

export function previewMenu(data: PreviewMenuData = menu): PreviewMenu {
  const keys = new Set<string>()
  const byUrl = new Map<string, string>()
  const urls: string[] = []

  const walk = (nodes: Record<string, Node>, parents: string[]) => {
    for (const [name, node] of Object.entries(nodes)) {
      const key = [...parents, name].join('.')
      keys.add(key)
      if (isPage(node.url)) {
        const url = normalizePreviewUrl(node.url)
        const taken = byUrl.get(url)
        if (taken) throw new Error(`Preview menu: "${node.url}" is listed twice, as ${taken} and ${key}`)
        byUrl.set(url, key)
        urls.push(node.url)
      }
      if (node.children) walk(node.children, [...parents, name])
    }
  }
  walk(data, [])

  const keyOf = (pathname: string): string | undefined => byUrl.get(normalizePreviewUrl(pathname))

  return {
    items: Object.entries(data),
    urls,
    keyOf,
    activePath({ pathname, key }) {
      if (key !== undefined && !keys.has(key)) throw new Error(`Preview menu: pageMenu="${key}" on ${pathname} names no entry of shared/data/menu.json`)
      return (key ?? keyOf(pathname))?.split('.') ?? []
    },
  }
}

export interface PreviewMenuGroupEntries extends PreviewMenuGroup {
  key: string
  entries: [key: string, entry: PreviewMenuEntry][]
}

/**
 * The submenus of a dropdown whose item has `groups`, in the order the groups
 * are declared, each with its entries by title. An entry without a group is
 * returned in `ungrouped`, so that a page added without one still shows in the
 * menu. A group the item does not declare is a typo, and an error.
 */
export function menuGroups(itemKey: string, item: PreviewMenuItem): { groups: PreviewMenuGroupEntries[]; ungrouped: [key: string, entry: PreviewMenuEntry][] } {
  const groups = new Map<string, PreviewMenuGroupEntries>(Object.entries(item.groups ?? {}).map(([key, group]) => [key, { ...group, key, entries: [] }]))
  const ungrouped: [key: string, entry: PreviewMenuEntry][] = []

  for (const [key, entry] of Object.entries(item.children ?? {})) {
    if (entry.group === undefined) {
      ungrouped.push([key, entry])
      continue
    }
    const group = groups.get(entry.group)
    if (!group) throw new Error(`Preview menu: ${itemKey}.${key} names "${entry.group}", which is no group of ${itemKey}.groups`)
    group.entries.push([key, entry])
  }

  const byTitle = ([, a]: [string, PreviewMenuEntry], [, b]: [string, PreviewMenuEntry]) => a.title.localeCompare(b.title, 'en')
  for (const group of groups.values()) group.entries.sort(byTitle)
  return { groups: [...groups.values()], ungrouped: ungrouped.sort(byTitle) }
}
