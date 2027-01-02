import { describe, expect, it } from 'vitest'
import { docsMenu, normalizeDocsUrl } from './docs-menu'
import type { DocsMenuSection } from './docs-menu'

const sections: DocsMenuSection[] = [
  {
    title: 'UI',
    children: [
      { title: 'Introduction', url: '/ui' },
      {
        title: 'Getting started',
        url: '/ui/start',
        children: [
          { title: 'Install', url: '/ui/start/install' },
          { title: 'Download', url: '/ui/start/download' },
        ],
      },
      { title: 'Frameworks', url: '/ui/start/frameworks', children: [{ title: 'React', url: '/ui/start/frameworks/react' }] },
      { title: 'Resources', children: [{ title: 'Figma', url: '/ui/figma' }] },
      { title: 'Changelog', url: 'https://example.com/changelog' },
    ],
  },
  { title: 'Icons', children: [{ title: 'Introduction', url: '/icons' }] },
  { title: 'Empty' },
]

const menu = docsMenu(sections)
const group = (title: string) => sections[0]!.children!.find((item) => item.title === title)!

describe('normalizeDocsUrl', () => {
  it('drops the trailing slash and keeps the root', () => {
    expect(['/ui/', 'ui/a', '/ui//a/', '/', ''].map(normalizeDocsUrl)).toEqual(['/ui', '/ui/a', '/ui/a', '/', '/'])
  })
})

describe('urls', () => {
  it('lists every page in reading order, a group before its children', () => {
    expect(menu.urls).toEqual(['/ui', '/ui/start', '/ui/start/install', '/ui/start/download', '/ui/start/frameworks', '/ui/start/frameworks/react', '/ui/figma', '/icons'])
  })

  it('leaves out a link to another site', () => {
    expect(menu.urls).not.toContain('https://example.com/changelog')
  })
})

describe('titleOf', () => {
  it('gives the title the menu uses, at any depth', () => {
    expect(menu.titleOf('/ui/start')).toBe('Getting started')
    expect(menu.titleOf('/ui/start/frameworks/react')).toBe('React')
  })

  it('is undefined for a page the menu does not list', () => {
    expect(menu.titleOf('/ui/missing')).toBeUndefined()
  })
})

describe('neighbours', () => {
  it('are the siblings before and after the page', () => {
    expect(menu.neighbours('/ui/start')).toEqual({ prev: { title: 'Introduction', url: '/ui' }, next: { title: 'Frameworks', url: '/ui/start/frameworks' } })
  })

  it('stay inside the group: the last child has no next page', () => {
    expect(menu.neighbours('/ui/start/download')).toEqual({ prev: { title: 'Install', url: '/ui/start/install' }, next: null })
    expect(menu.neighbours('/ui/start/install')?.prev).toBeNull()
  })

  it('skip a sibling that has no page of its own', () => {
    expect(menu.neighbours('/ui/start/frameworks')?.next).toBeNull()
  })

  it('do not cross into the next section', () => {
    expect(menu.neighbours('/icons')).toEqual({ prev: null, next: null })
  })

  it('are null for a page the menu does not list', () => {
    expect(menu.neighbours('/ui/missing')).toBeNull()
  })
})

describe('isExpanded', () => {
  it('is true on the group page and on its direct children', () => {
    expect(menu.isExpanded(group('Getting started'), '/ui/start')).toBe(true)
    expect(menu.isExpanded(group('Getting started'), '/ui/start/install')).toBe(true)
  })

  // /ui/start/frameworks/react sits under the url of "Getting started", but
  // belongs to the "Frameworks" group.
  it('is false for a page of another group, also when the urls share a prefix', () => {
    expect(menu.isExpanded(group('Getting started'), '/ui/start/frameworks/react')).toBe(false)
    expect(menu.isExpanded(group('Frameworks'), '/ui/start/frameworks/react')).toBe(true)
  })

  it('works for a group without a page of its own', () => {
    expect(menu.isExpanded(group('Resources'), '/ui/figma')).toBe(true)
    expect(menu.isExpanded(group('Resources'), '/ui')).toBe(false)
  })
})

describe('headings', () => {
  it('give each group with children its own heading, then the loose pages of the section', () => {
    expect(menu.headings()).toEqual([
      { title: 'UI — Getting started', urls: ['/ui/start', '/ui/start/install', '/ui/start/download'] },
      { title: 'UI — Frameworks', urls: ['/ui/start/frameworks', '/ui/start/frameworks/react'] },
      { title: 'UI — Resources', urls: ['/ui/figma'] },
      { title: 'UI', urls: ['/ui'] },
      { title: 'Icons', urls: ['/icons'] },
    ])
  })
})

describe('a broken tree', () => {
  it('throws when a url is listed twice', () => {
    expect(() =>
      docsMenu([
        {
          title: 'UI',
          children: [
            { title: 'A', url: '/ui/a' },
            { title: 'Group', url: '/ui/g', children: [{ title: 'A again', url: '/ui/a' }] },
          ],
        },
      ]),
    ).toThrow('"/ui/a" is listed twice')
  })

  it('throws when a url is not in its canonical form', () => {
    expect(() => docsMenu([{ title: 'UI', children: [{ title: 'A', url: '/ui/a/' }] }])).toThrow('"/ui/a/" is not in its canonical form "/ui/a"')
  })
})

describe('a group nested in a group', () => {
  const frameworks = { title: 'Frameworks', url: '/ui/start/frameworks', children: [{ title: 'React', url: '/ui/start/frameworks/react' }] }
  const start = { title: 'Getting started', url: '/ui/start', children: [{ title: 'Install', url: '/ui/start/install' }, frameworks] }
  const nested = docsMenu([{ title: 'UI', children: [start] }])

  it('is listed in reading order and is a sibling of the pages around it', () => {
    expect(nested.urls).toEqual(['/ui/start', '/ui/start/install', '/ui/start/frameworks', '/ui/start/frameworks/react'])
    expect(nested.neighbours('/ui/start/install')?.next).toEqual({ title: 'Frameworks', url: '/ui/start/frameworks' })
  })

  it('is expanded on its own pages only', () => {
    expect(nested.isExpanded(frameworks, '/ui/start/frameworks/react')).toBe(true)
    expect(nested.isExpanded(frameworks, '/ui/start/install')).toBe(false)
  })

  it('has a heading of its own', () => {
    expect(nested.headings()).toEqual([
      { title: 'UI — Getting started', urls: ['/ui/start', '/ui/start/install'] },
      { title: 'UI — Frameworks', urls: ['/ui/start/frameworks', '/ui/start/frameworks/react'] },
    ])
  })
})

describe('the shipped menu', () => {
  it('loads and lists every page once', () => {
    const { urls } = docsMenu()
    expect(urls.length).toBeGreaterThan(100)
    expect(new Set(urls).size).toBe(urls.length)
  })
})
