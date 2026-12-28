import { afterEach, describe, expect, it, vi } from 'vitest'
import { createFlash, fetchText } from './copy-feedback'

describe('fetchText', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('returns the text of the file', async () => {
    vi.stubGlobal('fetch', () => Promise.resolve(new Response('# Title')))

    await expect(fetchText('/page.md')).resolves.toBe('# Title')
  })

  it('rejects an error page', async () => {
    vi.stubGlobal('fetch', () => Promise.resolve(new Response('Not found', { status: 404 })))

    await expect(fetchText('/page.md')).rejects.toThrow('404')
  })
})

describe('createFlash', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('turns the state off after the last call', () => {
    vi.useFakeTimers()
    const states: boolean[] = []
    const flash = createFlash((on) => states.push(on), 2000)

    flash()
    vi.advanceTimersByTime(1500)
    flash()
    vi.advanceTimersByTime(1500)
    expect(states).toEqual([true, true])

    vi.advanceTimersByTime(500)
    expect(states).toEqual([true, true, false])

    vi.advanceTimersByTime(5000)
    expect(states).toEqual([true, true, false])
  })
})
