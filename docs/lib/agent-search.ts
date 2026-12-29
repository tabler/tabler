// How the docs advertise their search endpoint to agents (Search for Agents,
// https://developers.cloudflare.com/ai-search/how-to/search-for-agents/): as
// <meta name="agent:…"> tags in the html pages and as an `agent:` front matter
// block in their markdown versions. The endpoint is pages/.well-known/search.ts.
import { site } from '@shared/lib/site'

export const AGENT_SEARCH_PATH = '/.well-known/search'

/** `{query}` is a literal placeholder that the agent replaces. */
export const agentSearch = {
  instructions: 'Use this search API to find relevant content across the Tabler docs with keywords, instead of crawling individual pages. Results are returned in Markdown.',
  endpoint: `${site.docsUrl}${AGENT_SEARCH_PATH}?q={query}`,
  method: 'GET',
  documentation: `${site.docsUrl}/ui/getting-started/ai#search`,
}

/** The yaml front matter block for a markdown page. JSON strings are valid yaml. */
export const agentFrontMatter = (): string => ['---', 'agent:', ...Object.entries(agentSearch).map(([key, value]) => `  ${key}: ${JSON.stringify(value)}`), '---', '', ''].join('\n')
