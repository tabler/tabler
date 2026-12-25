import { describe, expect, it } from 'vitest'
import { formatCharCount } from './char-count'

describe('formatCharCount', () => {
  it('shows the count and the limit', () => {
    expect(formatCharCount('Hello', 20)).toBe('5/20')
    expect(formatCharCount('', 20)).toBe('0/20')
  })

  it('shows only the count without a limit', () => {
    expect(formatCharCount('Hello', undefined, '{remaining} left')).toBe('5')
  })

  it('fills a custom format', () => {
    expect(formatCharCount('Hello', 4, '{remaining} of {max} {unknown}')).toBe('-1 of 4 {unknown}')
  })

  it('counts a line break once', () => {
    expect(formatCharCount('a\r\nb', 20)).toBe('3/20')
  })
})
