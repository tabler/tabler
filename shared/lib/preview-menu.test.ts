import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { menuGroups, normalizePreviewUrl, previewMenu, type PreviewMenuData } from './preview-menu'

const data: PreviewMenuData = {
  home: { title: 'Home', url: 'index.html' },
  base: {
    title: 'Interface',
    children: {
      alerts: { title: 'Alerts', url: 'alerts.html' },
      auth: { title: 'Authentication', children: { 'sign-in': { title: 'Sign in', url: 'sign-in.html' } } },
      marketing: { title: 'Marketing', url: 'marketing.html' },
      docs: { title: 'Documentation', url: 'https://docs.tabler.io' },
      soon: { title: 'Soon', url: '#' },
    },
  },
}
const menu = previewMenu(data)

describe('normalizePreviewUrl', () => {
  it('gives a menu url and the address of its page one form, in dev and in the build', () => {
    for (const url of ['alerts.html', './alerts.html', '/alerts', '/alerts/', '/alerts.html', '/alerts.html?theme=dark#top']) expect(normalizePreviewUrl(url)).toBe('alerts')
  })

  it('reads the root as the index page', () => {
    for (const url of ['index.html', '/', '/index.html', '']) expect(normalizePreviewUrl(url)).toBe('index')
  })

  it('reads the index page of a directory as the directory', () => {
    for (const url of ['marketing.html', '/marketing', '/marketing/', '/marketing/index.html']) expect(normalizePreviewUrl(url)).toBe('marketing')
    expect(normalizePreviewUrl('/marketing/about.html')).toBe('marketing/about')
  })
})

describe('keyOf', () => {
  it('finds the entry that links to a page, at any depth', () => {
    expect(menu.keyOf('/')).toBe('home')
    expect(menu.keyOf('/alerts')).toBe('base.alerts')
    expect(menu.keyOf('/sign-in.html')).toBe('base.auth.sign-in')
  })

  it('is undefined for a page the menu does not list', () => {
    expect(menu.keyOf('/changelog')).toBeUndefined()
    expect(menu.keyOf('/marketing/about')).toBeUndefined()
  })
})

describe('activePath', () => {
  it('is the keys down to the entry with the address of the page', () => {
    expect(menu.activePath({ pathname: '/sign-in' })).toEqual(['base', 'auth', 'sign-in'])
  })

  it('is empty for a page the menu does not list', () => {
    expect(menu.activePath({ pathname: '/changelog' })).toEqual([])
  })

  it('takes the key a page gives over its address', () => {
    expect(menu.activePath({ pathname: '/alerts', key: 'home' })).toEqual(['home'])
  })

  it('accepts the key of a group, which has no url of its own', () => {
    expect(menu.activePath({ pathname: '/reset', key: 'base.auth' })).toEqual(['base', 'auth'])
  })

  it('throws on a key the menu does not have, naming the page', () => {
    expect(() => menu.activePath({ pathname: '/alerts', key: 'base.alert' })).toThrow('pageMenu="base.alert" on /alerts names no entry')
  })
})

describe('urls', () => {
  it('lists the links to pages of the site, without external links and placeholders', () => {
    expect(menu.urls).toEqual(['index.html', 'alerts.html', 'sign-in.html', 'marketing.html'])
  })
})

describe('a url listed twice', () => {
  it('throws and names both entries', () => {
    const twice: PreviewMenuData = { a: { title: 'A', url: 'alerts.html' }, b: { title: 'B', children: { c: { title: 'C', url: './alerts.html' } } } }
    expect(() => previewMenu(twice)).toThrow('"./alerts.html" is listed twice, as a and b.c')
  })

  it('does not count placeholders', () => {
    expect(() => previewMenu({ a: { title: 'A', url: '#' }, b: { title: 'B', url: '#' } })).not.toThrow()
  })
})

describe('shared/data/menu.json', () => {
  const pages = join(__dirname, '../../preview/pages')

  it('links only to pages that exist', () => {
    const missing = previewMenu().urls.filter((url) => {
      const page = normalizePreviewUrl(url)
      return !existsSync(join(pages, `${page}.astro`)) && !existsSync(join(pages, page, 'index.astro'))
    })
    expect(missing).toEqual([])
  })

  it('names a group for every entry of an item that has groups', () => {
    const ungrouped = previewMenu().items.flatMap(([key, item]) => (item.groups ? menuGroups(key, item).ungrouped.map(([name]) => `${key}.${name}`) : []))
    expect(ungrouped).toEqual([])
  })
})

describe('menuGroups', () => {
  const item = {
    title: 'Interface',
    groups: { feedback: { title: 'Feedback' }, base: { title: 'Base' } },
    children: {
      toasts: { title: 'Toasts', url: 'toasts.html', group: 'feedback' },
      colors: { title: 'Colors', url: 'colors.html', group: 'base' },
      alerts: { title: 'Alerts', url: 'alerts.html', group: 'feedback' },
    },
  }

  it('gives a submenu per group, in the declared order, with its entries by title', () => {
    const { groups, ungrouped } = menuGroups('base', item)
    expect(groups.map((group) => [group.key, group.title])).toEqual([
      ['feedback', 'Feedback'],
      ['base', 'Base'],
    ])
    expect(groups[0]!.entries.map(([key]) => key)).toEqual(['alerts', 'toasts'])
    expect(ungrouped).toEqual([])
  })

  it('keeps an entry without a group, by title, outside the groups', () => {
    const children = { ...item.children, tabs: { title: 'Tabs', url: 'tabs.html' }, steps: { title: 'Steps', url: 'steps.html' } }
    const { groups, ungrouped } = menuGroups('base', { ...item, children })
    expect(ungrouped.map(([key]) => key)).toEqual(['steps', 'tabs'])
    expect(groups.flatMap((group) => group.entries)).toHaveLength(3)
  })

  it('refuses an entry that names an undeclared group', () => {
    expect(() => menuGroups('base', { ...item, children: { tabs: { title: 'Tabs', url: 'tabs.html', group: 'nav' } } })).toThrow('base.tabs names "nav"')
  })

  it('declares only groups the real menu can render', () => {
    for (const [key, entry] of previewMenu().items) {
      if (entry.groups) expect(() => menuGroups(key, entry)).not.toThrow()
    }
  })
})
