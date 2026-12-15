// Keyword search over the docs, for the /.well-known/search endpoint that agents
// call. The browser search (Pagefind) reads its index from static files through
// wasm and returns html excerpts; this one runs on the server and returns
// markdown. Pages are ranked with BM25, plus a bonus for words in the title, so
// "button" finds the Button page before the pages that only mention buttons.

export interface SearchPage {
  title: string
  description: string
  /** page url on the docs site, e.g. `/ui/components/button` */
  url: string
  /** text that describes the page but is not in its body, e.g. the summary and class names */
  keywords: string
  /** prose of the page as markdown, see `mdxToProse` */
  body: string
}

export interface SearchSection {
  /** null for the text above the first heading */
  heading: string | null
  anchor: string | null
  text: string
}

export interface SearchResult {
  title: string
  description: string
  url: string
  /** best matching sections, best first; empty when only the title, description or keywords match */
  sections: SearchSection[]
}

interface IndexedSection extends SearchSection {
  counts: Map<string, number>
}

interface IndexedPage {
  page: SearchPage
  titleTokens: Set<string>
  counts: Map<string, number>
  length: number
  sections: IndexedSection[]
}

export interface SearchIndex {
  pages: IndexedPage[]
  /** number of pages each token appears on */
  frequency: Map<string, number>
  averageLength: number
}

const STOP_WORDS = new Set('a an and are as at be by can do does for from how i in into is it its my of on or that the this to use using what when where which with you your'.split(' '))

// BM25 defaults: term saturation and length normalization
const K1 = 1.2
const B = 0.75
const TITLE_BONUS = 3
// how many times a word counts, by where it appears
const WEIGHTS = { title: 5, description: 3, heading: 3, keywords: 2, body: 1 }

/**
 * One form for the singular and the plural of a word. The result is only compared,
 * never shown, so it does not have to be a word: `cache` and `caches` give `cach`.
 */
function singular(word: string): string {
  if (word.length <= 3) return word
  const base = /[^su]s$|menus$/.test(word) ? word.slice(0, -1) : word
  if (base.length <= 3) return base
  // galleries → gallerie → gallery, classes → classe → class
  return base.replace(/ie$/, 'y').replace(/(ss|us|x|ch|sh)e$/, '$1')
}

/** Lowercase words of a text, without stop words; a plural and its singular give the same token. */
export function tokenize(text: string): string[] {
  return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter((word) => !STOP_WORDS.has(word)).map(singular)
}

function addTokens(counts: Map<string, number>, tokens: string[], weight: number): void {
  for (const token of tokens) counts.set(token, (counts.get(token) ?? 0) + weight)
}

/** The prose of an MDX page: no imports, code blocks or components, only the text inside them. */
export function mdxToProse(source: string): string {
  return (
    source
      .replace(/<Code\b[^>]*?code=\{`[\s\S]*?`\}[\s\S]*?\/>/g, '')
      // fences inside a list item are indented
      .replace(/^[ \t]*(`{3,}|~{3,})[^\n]*\n[\s\S]*?^[ \t]*\1[ \t]*$/gm, '')
      .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
      // imports and exports: in MDX such a block runs to the next blank line
      .replace(/^(?:import|export)\s.*(?:\n.*\S.*)*/gm, '')
      // the html= template literal may contain `>`, so it goes before the attribute scan
      .replace(/<Example\b(?:[^>]*?html=\{`[\s\S]*?`\})?[^>]*?(?:\/>|>[\s\S]*?<\/Example>)/g, '')
      // an element with its content in set:html, in the docs always an inline script
      .replace(/^<[a-z][^>\n]*\bset:html=\{`[\s\S]*?`\}\s*\/>[ \t]*$/gm, '')
      // html blocks are layout or demo markup, often with JSX expressions inside
      .replace(/^<([a-z][a-z0-9]*)\b[^\n]*\n[\s\S]*?^<\/\1>[ \t]*$/gm, '')
      // inline code is matched first and kept: `<Alert />` in a sentence is text, not a component
      .replace(/(`[^`\n]*`)|<\/?[A-Z][A-Za-z]*\b[^>]*>/g, (_match, code: string | undefined) => code ?? '')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
  )
}

/** Splits markdown at its h2 and h3 headings. Anchors follow the ids the docs pages render. */
export function splitSections(markdown: string): SearchSection[] {
  const sections: SearchSection[] = []
  const used = new Map<string, number>()
  let current: SearchSection = { heading: null, anchor: null, text: '' }

  const push = () => {
    const text = current.text.trim()
    if (text) sections.push({ ...current, text })
  }

  for (const line of markdown.split('\n')) {
    const heading = line.match(/^(#{2,6})\s+(.+?)\s*$/)
    if (!heading) {
      current.text += `${line}\n`
      continue
    }

    const title = heading[2]!.replace(/`/g, '')
    const slug = title
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s_-]/gu, '')
      .replace(/\s/g, '-')
    const repeat = used.get(slug) ?? 0
    used.set(slug, repeat + 1)

    // h4 and below stay in their section, but still take up an id
    if (heading[1]!.length > 3) {
      current.text += `**${title}**\n`
      continue
    }
    push()
    current = { heading: title, anchor: repeat ? `${slug}-${repeat}` : slug, text: '' }
  }
  push()

  return sections
}

/** Prepares the pages for `searchPages`. Build it once and reuse it. */
export function createSearchIndex(pages: SearchPage[]): SearchIndex {
  const frequency = new Map<string, number>()

  const indexed = pages.map((page): IndexedPage => {
    const titleTokens = tokenize(page.title)
    const counts = new Map<string, number>()
    addTokens(counts, titleTokens, WEIGHTS.title)
    addTokens(counts, tokenize(page.description), WEIGHTS.description)
    addTokens(counts, tokenize(page.keywords), WEIGHTS.keywords)

    const sections = splitSections(page.body).map((section): IndexedSection => {
      const sectionCounts = new Map<string, number>()
      addTokens(sectionCounts, tokenize(section.heading ?? ''), WEIGHTS.heading)
      addTokens(sectionCounts, tokenize(section.text), WEIGHTS.body)
      for (const [token, count] of sectionCounts) counts.set(token, (counts.get(token) ?? 0) + count)
      return { ...section, counts: sectionCounts }
    })

    for (const token of counts.keys()) frequency.set(token, (frequency.get(token) ?? 0) + 1)
    const length = [...counts.values()].reduce((sum, count) => sum + count, 0)
    return { page, titleTokens: new Set(titleTokens), counts, length, sections }
  })

  const averageLength = indexed.reduce((sum, { length }) => sum + length, 0) / (indexed.length || 1)
  return { pages: indexed, frequency, averageLength }
}

/** The best matching pages, best first. Empty when no word of the query is in the docs. */
export function searchPages(index: SearchIndex, query: string, { limit = 8, sectionsPerPage = 2 } = {}): SearchResult[] {
  const terms = [...new Set(tokenize(query))]
  const rarity = (term: string) => {
    const frequency = index.frequency.get(term) ?? 0
    return Math.log(1 + (index.pages.length - frequency + 0.5) / (frequency + 0.5))
  }

  const scorePage = ({ counts, titleTokens, length }: IndexedPage) => {
    const normalization = K1 * (1 - B + B * (length / index.averageLength))
    return terms.reduce((score, term) => {
      const count = counts.get(term)
      if (!count) return score
      const bonus = titleTokens.has(term) ? TITLE_BONUS / titleTokens.size : 0
      return score + rarity(term) * ((count * (K1 + 1)) / (count + normalization) + bonus)
    }, 0)
  }

  const scoreSection = ({ counts }: IndexedSection) =>
    terms.reduce((score, term) => {
      const count = counts.get(term) ?? 0
      return score + rarity(term) * (count / (count + K1))
    }, 0)

  return index.pages
    .map((indexed) => ({ indexed, score: scorePage(indexed) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.indexed.page.url.localeCompare(b.indexed.page.url))
    .slice(0, limit)
    .map(({ indexed: { page, sections } }) => ({
      title: page.title,
      description: page.description,
      url: page.url,
      sections: sections
        .map((section) => ({ section, score: scoreSection(section) }))
        .filter(({ score }) => score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, sectionsPerPage)
        .map(({ section: { heading, anchor, text } }) => ({ heading, anchor, text })),
    }))
}

/** Cuts a text to about `max` characters at a line or word boundary. */
export function truncate(text: string, max: number): string {
  if (text.length <= max) return text
  const cut = text.slice(0, max)
  const end = Math.max(cut.lastIndexOf('\n'), cut.lastIndexOf(' '))
  return `${cut.slice(0, end > 0 ? end : max).trimEnd()} …`
}

export interface RenderOptions {
  /** prepended to every url, e.g. `https://docs.tabler.io` */
  baseUrl: string
  /** markdown version of a page url */
  markdownUrl: (url: string) => string
  /** longest excerpt of a section, in characters */
  excerptLength?: number
}

/**
 * Makes the links of an excerpt absolute. On the page `#usage` and `/ui/forms` are
 * relative to the docs; in a search response they would point at the endpoint.
 */
export function resolveLinks(markdown: string, baseUrl: string, pageUrl: string): string {
  return markdown.replace(/(`[^`\n]*`)|\]\(([#/])/g, (_match, code: string | undefined, start: string) => code ?? `](${baseUrl}${start === '#' ? pageUrl : ''}${start}`)
}

/** Search results as a markdown document. The h1 is fixed: agents recognize a result page by it. */
export function renderSearchResults(query: string, results: SearchResult[], { baseUrl, markdownUrl, excerptLength = 700 }: RenderOptions): string {
  const title = `# Search results for: "${query.replace(/\s+/g, ' ').trim()}"`
  if (!results.length) return `${title}\n\nNo results. Try fewer or more general words, or read the index of all pages: ${baseUrl}/llms.txt\n`

  const pages = results.map(({ title: pageTitle, description, url, sections }) => {
    const excerpts = sections.map(({ heading, anchor, text }) => {
      const excerpt = resolveLinks(truncate(text, excerptLength), baseUrl, url)
      return heading ? `### [${heading}](${baseUrl}${url}#${anchor})\n\n${excerpt}` : excerpt
    })
    return [`## [${pageTitle}](${baseUrl}${markdownUrl(url)})`, description, ...excerpts].join('\n\n')
  })

  return `${title}\n\nExcerpts leave out the code examples. Open the link of a page for its full text and markup.\n\n${pages.join('\n\n')}\n`
}
