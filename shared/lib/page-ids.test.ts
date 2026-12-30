import { describe, expect, it } from 'vitest'
import { nextPageId } from './page-ids'

describe('nextPageId', () => {
  it('counts up within one render', () => {
    const render = {}
    expect(nextPageId(render, 'check')).toBe('check-1')
    expect(nextPageId(render, 'check')).toBe('check-2')
  })

  it('counts every prefix on its own', () => {
    const render = {}
    expect(nextPageId(render, 'check')).toBe('check-1')
    expect(nextPageId(render, 'radio')).toBe('radio-1')
    expect(nextPageId(render, 'check')).toBe('check-2')
  })

  it('starts again for another render', () => {
    expect(nextPageId({}, 'check')).toBe('check-1')
    expect(nextPageId({}, 'check')).toBe('check-1')
  })
})
