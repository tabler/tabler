// The top-level sections of the docs (Tabler UI, Icons, Illustrations, ...),
// derived from the menu in shared/data/docs.json. They drive the section links
// in the header and decide which part of the menu the sidebar shows.
import docs from '@data/docs.json'

export interface DocsSection {
  /** short link label: the menu title without the "Tabler " prefix, unless `labels` names it */
  label: string
  /** the menu title, e.g. "Tabler Icons" */
  title: string
  /** url of the section's index page, e.g. "/icons" */
  url: string
}

type MenuSection = { title: string; children?: { url?: string }[] }

/** Link labels that differ from the menu title, by section url. */
const labels: Record<string, string> = {
  '/ui': 'UI Kit',
}

export const docsSections: DocsSection[] = (docs.menu as MenuSection[]).flatMap((section) => {
  const url = section.children?.[0]?.url
  return url ? [{ label: labels[url] ?? section.title.replace(/^Tabler\s+/, ''), title: section.title, url }] : []
})

/** The section a docs url belongs to; undefined for the homepage and pages outside every section. */
export function getDocsSection(url: string): DocsSection | undefined {
  return docsSections.find((section) => url === section.url || url.startsWith(`${section.url}/`))
}
