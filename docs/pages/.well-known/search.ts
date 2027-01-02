// Search for Agents: GET /.well-known/search?q={query} returns the best matching
// docs pages as markdown. The only route of the docs that runs per request — the
// results depend on the query — so on Vercel it is a function. It reads the MDX
// source and does not render the pages, to keep that function small.
import type { APIRoute } from 'astro'
import { getCollection } from 'astro:content'
import { createSearchIndex, mdxToProse, renderSearchResults, searchPages } from '@shared/lib/docs-search'
import type { SearchIndex } from '@shared/lib/docs-search'
import { site } from '@shared/lib/site'
import { AGENT_SEARCH_PATH } from '@lib/agent-search'
import { resolveProseExpressions } from '@lib/docs-expressions'
import { docsUrlFromId } from '@lib/docs-pages'
import { markdownUrlFromDocsUrl } from '@lib/markdown-url'

export const prerender = false

const MAX_QUERY_LENGTH = 200

// built on the first request, then kept for the life of the function instance
let index: Promise<SearchIndex> | undefined

const loadIndex = () =>
  (index ??= getCollection('docs').then((entries) =>
    createSearchIndex(
      entries.map(({ id, data, body }) => ({
        title: data.title,
        description: data.description,
        url: docsUrlFromId(id),
        // the summary is the lead of the page and is not part of its body
        keywords: [
          data.summary,
          ...Object.values(data.classnames ?? {})
            .flat()
            .map((row) => `${row.class} ${row.desc}`),
        ].join(' '),
        body: resolveProseExpressions(mdxToProse(body ?? '')),
      })),
    ),
  ))

export const GET: APIRoute = async ({ url }) => {
  const query = (url.searchParams.get('q') ?? '').trim()

  if (!query || query.length > MAX_QUERY_LENGTH) {
    return new Response(`Pass a search query of 1 to ${MAX_QUERY_LENGTH} characters: ${AGENT_SEARCH_PATH}?q={query}\n`, {
      status: 400,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
  }

  const results = searchPages(await loadIndex(), query)
  // Same rule as baseUrl() in lib/llms.ts, which is not imported: it would pull the
  // MDX renderer into the function. Not import.meta.env.DEV, which is also true in
  // Vercel preview builds.
  const baseUrl = process.env.NODE_ENV === 'development' ? '' : site.docsUrl

  return new Response(renderSearchResults(query, results, { baseUrl, markdownUrl: markdownUrlFromDocsUrl }), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  })
}
