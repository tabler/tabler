import { describe, expect, it } from 'vitest'
import { formatUtcTimestamp } from './date-format'

describe('formatUtcTimestamp', () => {
  it('formats a date as "YYYY-MM-DD HH:MM +0000"', () => {
    const date = new Date(Date.UTC(2025, 10, 28, 8, 5))
    expect(formatUtcTimestamp(date)).toBe('2025-11-28 08:05 +0000')
  })
})
