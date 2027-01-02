import { describe, expect, it } from 'vitest'
import type { SearchPage } from './docs-search'
import { createSearchIndex, mdxToProse, renderSearchResults, resolveLinks, searchPages, splitSections, tokenize, truncate } from './docs-search'

const page = (title: string, rest: Partial<SearchPage> = {}): SearchPage => ({ title, description: '', url: `/${title.toLowerCase()}`, keywords: '', body: '', ...rest })

describe('tokenize', () => {
  it('lowercases, splits class names and drops stop words', () => {
    expect(tokenize('How to use the .btn-outline Class')).toEqual(['btn', 'outline', 'class'])
  })

  it('gives a plural and its singular the same token', () => {
    const pairs = { modal: 'modals', gallery: 'galleries', cookie: 'cookies', class: 'classes', box: 'boxes', switch: 'switches', cache: 'caches', status: 'statuses', menu: 'menus', table: 'tables' }
    for (const [one, many] of Object.entries(pairs)) expect(tokenize(many)).toEqual(tokenize(one))
    expect(tokenize('class status css')).toEqual(['class', 'status', 'css'])
  })
})

describe('mdxToProse', () => {
  it('drops imports, comments, fences, code components and examples', () => {
    const source = ["import Icon from '@ui/Icon.astro'", '', 'Intro.', '', '{/* note */}', '```html', '## not a heading', '```', '', '<Code lang="html" code={`<b>x</b>`} />', '<Example html={`<i>y</i>`} />', '<Example>', '<p>z</p>', '</Example>', '', 'Outro.'].join('\n')
    expect(mdxToProse(source)).toBe('Intro.\n\nOutro.')
  })

  it('drops exports, also when they span several lines', () => {
    expect(mdxToProse("Intro.\n\nexport const bases = {\n  slate: ['#f8fafc'],\n};\n\nexport const one = 1\n\nOutro.")).toBe('Intro.\n\nOutro.')
  })

  it('drops inline scripts', () => {
    expect(mdxToProse('Intro.\n\n<script is:inline set:html={`\n  start()\n`} />\n\nOutro.')).toBe('Intro.\n\nOutro.')
  })

  it('drops indented fences and html blocks', () => {
    expect(mdxToProse('- Item:\n\n  ```html\n  <b>x</b>\n  ```\n\n<div class="row">\n  {items.map((item) => <b>{item}</b>)}\n</div>\n\nOutro.')).toBe('- Item:\n\nOutro.')
  })

  it('keeps the text inside a component and components named in inline code', () => {
    expect(mdxToProse('<Callout type="tip">Use `<Alert />` here.</Callout>')).toBe('Use `<Alert />` here.')
  })
})

describe('splitSections', () => {
  it('splits at h2 and h3 and keeps deeper headings inside', () => {
    expect(splitSections('Lead\n\n## Basic usage\nOne\n\n#### Detail\nTwo\n\n### `.btn` sizes\nThree')).toEqual([
      { heading: null, anchor: null, text: 'Lead' },
      { heading: 'Basic usage', anchor: 'basic-usage', text: 'One\n\n**Detail**\nTwo' },
      { heading: '.btn sizes', anchor: 'btn-sizes', text: 'Three' },
    ])
  })

  it('numbers repeated anchors and skips empty sections', () => {
    expect(splitSections('## Size\n\n## Size\nText').map(({ anchor }) => anchor)).toEqual(['size-1'])
  })
})

describe('searchPages', () => {
  const index = createSearchIndex([
    page('Card', { body: 'A card can hold a button, a second button and one more button.' }),
    page('Button', { description: 'Trigger an action.', body: 'Lead.\n\n## Outline\nA button with no background.\n\n## Sizes\nSmall and large.', keywords: 'btn btn-pill' }),
    page('Table', { body: 'Rows and columns.' }),
  ])

  it('ranks a title match above a page that only mentions the word', () => {
    expect(searchPages(index, 'buttons').map(({ title }) => title)).toEqual(['Button', 'Card'])
  })

  it('returns the matching sections only', () => {
    expect(searchPages(index, 'outline button')[0]?.sections.map(({ heading }) => heading)).toEqual(['Outline'])
  })

  it('finds a page by keyword with no section to show', () => {
    expect(searchPages(index, 'btn-pill')).toEqual([{ title: 'Button', description: 'Trigger an action.', url: '/button', sections: [] }])
  })

  it('honors the limit', () => {
    expect(searchPages(index, 'button', { limit: 1 })).toHaveLength(1)
  })

  it('finds nothing for unknown words, stop words or an empty index', () => {
    expect(searchPages(index, 'zebra')).toEqual([])
    expect(searchPages(index, 'how to')).toEqual([])
    expect(searchPages(createSearchIndex([]), 'button')).toEqual([])
  })
})

describe('truncate', () => {
  it('keeps short text and cuts long text at a word', () => {
    expect(truncate('one two', 20)).toBe('one two')
    expect(truncate('one two three', 9)).toBe('one two …')
    expect(truncate('abcdefgh', 4)).toBe('abcd …')
  })
})

describe('resolveLinks', () => {
  const resolve = (markdown: string) => resolveLinks(markdown, 'https://example.com', '/button')

  it('resolves fragments against the page and paths against the site', () => {
    expect(resolve('[a](#sizes) and [b](/ui/forms#text)')).toBe('[a](https://example.com/button#sizes) and [b](https://example.com/ui/forms#text)')
  })

  it('leaves absolute links and inline code alone', () => {
    expect(resolve('[a](https://tabler.io) `[b](#c)`')).toBe('[a](https://tabler.io) `[b](#c)`')
  })
})

describe('renderSearchResults', () => {
  const options = { baseUrl: 'https://example.com', markdownUrl: (url: string) => `${url}.md` }

  it('renders the results under the fixed heading, on one line', () => {
    const results = [{ title: 'Button', description: 'Trigger an action.', url: '/button', sections: [{ heading: 'Outline', anchor: 'outline', text: 'No background.' }] }]
    const markdown = renderSearchResults('outline\n# button', results, options)
    expect(markdown.split('\n')[0]).toBe('# Search results for: "outline # button"')
    expect(markdown).toContain('## [Button](https://example.com/button.md)\n\nTrigger an action.\n\n### [Outline](https://example.com/button#outline)\n\nNo background.')
  })

  it('says so when there are no results', () => {
    expect(renderSearchResults('zebra', [], options)).toContain('No results.')
  })
})
