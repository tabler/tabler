// String helpers used by the components.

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
