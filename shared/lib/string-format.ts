// String/number formatting helpers used by the demo data across components.
import { site } from './site'

/** Builds a docs.tabler.io URL from a path, e.g. "/ui/components/button#ghost-buttons". */
export function getDocsUrl(path: string): string {
  return `${site.docsUrl}${path}`
}

/** Uppercases the first char, lowercases the rest. */
export function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase()
}

/** Uppercases only the first char, leaves the rest untouched. */
export function ucFirst(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

const NAME_SUFFIXES = /^(jr|sr|ii|iii|iv)\.?$/i
const graphemes = new Intl.Segmenter('en', { granularity: 'grapheme' })

/** Takes up to two initials from a name: first and last word, skipping emoji and suffixes such as "III". */
export function firstLetters(s: string): string {
  const words = (s || '').split(/\s+/).filter((word) => /^[\p{L}\p{N}]/u.test(word))
  const names = words.filter((word, i) => i === 0 || !NAME_SUFFIXES.test(word))
  const ends = names.length > 1 ? [names[0], names[names.length - 1]] : names

  return ends.map((word) => [...graphemes.segment(word ?? '')][0]?.segment ?? '').join('')
}

/** Adds thousands separators to a number. */
export function formatNumber(value: number): string {
  return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

/** Shortens a number with a k/M/B suffix and up to two decimals, e.g. 1880000 -> "1.88M", 974 -> "974". */
export function formatCompact(value: number): string {
  const units: [number, string][] = [
    [1e9, 'B'],
    [1e6, 'M'],
    [1e3, 'k'],
  ]
  for (const [limit, suffix] of units) {
    if (Math.abs(value) >= limit) {
      return `${parseFloat((value / limit).toFixed(2))}${suffix}`
    }
  }
  return formatNumber(value)
}

/** Lowercases and collapses non-alphanumeric runs into single dashes, trimming edge dashes (e.g. "Create your URL" -> "create-your-url"). */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** Strips slashes and joins segments: "/ui/getting-started/" -> "uigetting-started". */
export function pathSlug(u: string): string {
  return u.split('/').filter(Boolean).join('')
}

/** Formats a millisecond duration as "M:SS". */
export function millisecondsToMinutes(value: number): string {
  const totalSeconds = Math.round(value / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`
}

/** Parses a "$1,234.56"-style currency string into a plain number. */
export function parseCurrency(s: string): number {
  return parseFloat(s.replace(/[$,]/g, ''))
}

/** Rounds to the given number of decimal digits, dropping trailing zeros. */
export function roundTo(x: number, digits = 8): number {
  return parseFloat(x.toFixed(digits))
}

/** Sorts items by a case-sensitive string key, without mutating the input array. */
export function sortBy<T>(items: T[], key: (item: T) => string): T[] {
  return [...items].sort((a, b) => {
    const l = key(a)
    const r = key(b)
    return l < r ? -1 : l > r ? 1 : 0
  })
}
