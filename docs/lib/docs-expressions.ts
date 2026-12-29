// JSX expressions the MDX pages use in prose. MDX evaluates them for the html
// pages; the markdown versions and the search index read the source, so they
// resolve them here.
import { site } from '@shared/lib/site'
import payments from '@data/payments.json'

/** A string or number field of `site`, as the MDX pages read it; undefined for anything else. */
export function siteValue(key: string): string | undefined {
  const value = (site as Record<string, unknown>)[key]
  return typeof value === 'string' || typeof value === 'number' ? String(value) : undefined
}

/** Resolves `{ site.iconsCount }` and `{ payments.length }`. Anything else is left as written. */
export function resolveProseExpressions(text: string): string {
  return text.replace(/\{\s*site\.(\w+)\s*\}/g, (match, key: string) => siteValue(key) ?? match).replace(/\{\s*payments\.length\s*\}/g, String(payments.length))
}
