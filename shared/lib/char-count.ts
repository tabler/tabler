/** The length as a browser reports it: a line break in a textarea is one character, also when the source has CRLF. */
export const charCount = (value: string): number => value.replace(/\r\n/g, '\n').length

/** The text of a character counter before JavaScript runs; the same rules as `packages/core/js/src/char-count.ts`. */
export function formatCharCount(value: string, max?: number, format = '{count}/{max}'): string {
  const count = charCount(value)
  if (max === undefined) {
    return String(count)
  }

  const values: Record<string, number> = { count, max, remaining: max - count }
  return format.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match))
}
