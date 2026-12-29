import { describe, expect, it } from 'vitest'
import { range } from './array'

describe('range', () => {
  it('builds an inclusive integer range', () => {
    expect(range(1, 4)).toEqual([1, 2, 3, 4])
  })

  it('returns an empty array when from > to', () => {
    expect(range(3, 1)).toEqual([])
  })
})
