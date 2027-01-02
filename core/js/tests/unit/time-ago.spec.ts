import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest'
import { clearFixture, getFixture } from '../helpers/fixture'
import { init } from '../../src/init'
import Tooltip from '../../src/bootstrap/tooltip'
import TimeAgo, { getRelativeTime } from '../../src/time-ago'

// Local time on purpose: day boundaries are the browser's calendar days.
const NOW = new Date(2026, 11, 5, 12, 0, 0)

const ago = (ms: number): Date => new Date(NOW.getTime() - ms)
const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

describe('getRelativeTime', () => {
  const at = (date: Date, now: Date = NOW) => getRelativeTime(date, now)

  it('should read under 45 seconds as now, both ways', () => {
    expect(at(ago(10 * SECOND))).toEqual({ value: 0, unit: 'second' })
    expect(at(ago(-30 * SECOND))).toEqual({ value: 0, unit: 'second' })
  })

  it('should count minutes up to 45 minutes', () => {
    expect(at(ago(45 * SECOND))).toEqual({ value: -1, unit: 'minute' })
    expect(at(ago(5 * MINUTE))).toEqual({ value: -5, unit: 'minute' })
    expect(at(ago(44 * MINUTE))).toEqual({ value: -44, unit: 'minute' })
  })

  it('should count hours, in the future too', () => {
    expect(at(ago(45 * MINUTE))).toEqual({ value: -1, unit: 'hour' })
    expect(at(ago(-3 * HOUR))).toEqual({ value: 3, unit: 'hour' })
  })

  it('should keep hours for a date from earlier the same day', () => {
    const lateEvening = new Date(2026, 11, 5, 23, 30)
    expect(at(new Date(2026, 11, 5, 0, 30), lateEvening)).toEqual({ value: -23, unit: 'hour' })
  })

  it('should count calendar days', () => {
    const morning = new Date(2026, 11, 5, 8, 0)
    expect(at(new Date(2026, 11, 4, 12, 0), morning)).toEqual({ value: -20, unit: 'hour' })
    expect(at(new Date(2026, 11, 4, 9, 0), morning)).toEqual({ value: -1, unit: 'day' })
    expect(at(ago(2 * DAY))).toEqual({ value: -2, unit: 'day' })
    expect(at(ago(-DAY))).toEqual({ value: 1, unit: 'day' })
  })

  it('should move to weeks, months and years', () => {
    expect(at(ago(7 * DAY))).toEqual({ value: -1, unit: 'week' })
    expect(at(ago(27 * DAY))).toEqual({ value: -4, unit: 'week' })
    expect(at(ago(45 * DAY))).toEqual({ value: -1, unit: 'month' })
    expect(at(ago(300 * DAY))).toEqual({ value: -10, unit: 'month' })
    expect(at(ago(400 * DAY))).toEqual({ value: -1, unit: 'year' })
    expect(at(ago(-800 * DAY))).toEqual({ value: 2, unit: 'year' })
  })
})

describe('TimeAgo', () => {
  let fixtureEl: HTMLElement

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] })
    vi.setSystemTime(NOW)
  })

  afterEach(() => {
    for (const element of fixtureEl.querySelectorAll<HTMLElement>('time, span')) {
      TimeAgo.getInstance(element)?.dispose()
    }

    clearFixture()
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  const mount = (date: Date | string, attributes = '', lang = 'en'): HTMLElement => {
    const datetime = date instanceof Date ? date.toISOString() : date
    fixtureEl.innerHTML = `<div lang="${lang}"><time datetime="${datetime}" data-bs-toggle="time-ago" ${attributes}>Server date</time></div>`
    return fixtureEl.querySelector('time')!
  }

  describe('NAME', () => {
    it('should return plugin name', () => {
      expect(TimeAgo.NAME).toBe('time-ago')
    })
  })

  describe('constructor', () => {
    it('should write the relative time from the datetime attribute', () => {
      const element = mount(ago(5 * MINUTE))
      new TimeAgo(element)

      expect(element.textContent).toBe('5 minutes ago')
    })

    it('should write words like now and yesterday', () => {
      const element = mount(ago(10 * SECOND))
      new TimeAgo(element)
      expect(element.textContent).toBe('now')

      TimeAgo.getInstance(element)!.update(ago(DAY))
      expect(element.textContent).toBe('yesterday')
    })

    it('should leave the text alone for a missing or invalid date', () => {
      const element = mount('not a date')
      new TimeAgo(element)

      expect(element.textContent).toBe('Server date')
      expect(element.hasAttribute('title')).toBe(false)
    })

    it('should read options from data attributes', () => {
      const element = mount(ago(DAY), 'data-bs-numeric="always" data-bs-style="short"')
      const instance = new TimeAgo(element)

      expect(instance._config.numeric).toBe('always')
      expect(element.textContent).toBe('1 day ago')
    })

    it('should start from data-tblr-toggle', () => {
      fixtureEl.innerHTML = `<div lang="en"><time datetime="${ago(3 * HOUR).toISOString()}" data-tblr-toggle="time-ago">Server date</time></div>`
      init(fixtureEl)

      const element = fixtureEl.querySelector('time')!
      expect(TimeAgo.getInstance(element)).toBeInstanceOf(TimeAgo)
      expect(element.textContent).toBe('3 hours ago')
    })
  })

  describe('locale', () => {
    it('should use the closest lang attribute', () => {
      const element = mount(ago(5 * MINUTE), '', 'pl')
      new TimeAgo(element)

      expect(element.textContent).toBe('5 minut temu')
    })

    it('should let the locale option win over lang', () => {
      const element = mount(ago(2 * DAY), 'data-bs-locale="de"', 'pl')
      new TimeAgo(element)

      expect(element.textContent).toBe('vorgestern')
    })

    it('should fall back to English for a malformed tag', () => {
      const element = mount(ago(5 * MINUTE))

      expect(() => new TimeAgo(element, { locale: 'pl_PL' })).not.toThrow()
      expect(element.textContent).toBe('5 minutes ago')
    })

    it('should follow a language change on refresh', () => {
      const element = mount(ago(5 * MINUTE))
      const instance = new TimeAgo(element)

      element.parentElement!.lang = 'pl'
      instance.refresh()

      expect(element.textContent).toBe('5 minut temu')
    })
  })

  describe('options', () => {
    it('should write "now" under 45 seconds with numeric always', () => {
      const element = mount(ago(10 * SECOND))
      new TimeAgo(element, { numeric: 'always' })

      expect(element.textContent).toBe('now')
    })

    it('should write the narrow style', () => {
      const element = mount(ago(5 * MINUTE))
      new TimeAgo(element, { style: 'narrow' })

      expect(element.textContent).toBe('5m ago')
    })

    it('should write an absolute date past the threshold', () => {
      const date = ago(10 * DAY)
      const element = mount(date, `data-bs-threshold="${7 * 24 * 3600}"`)
      new TimeAgo(element)

      expect(element.textContent).toBe(new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(date))
    })

    it('should take dateFormat from JSON', () => {
      const date = ago(10 * DAY)
      const element = mount(date, `data-bs-threshold="60" data-bs-date-format='{"month":"long","day":"numeric"}'`)
      new TimeAgo(element)

      expect(element.textContent).toBe(new Intl.DateTimeFormat('en', { month: 'long', day: 'numeric' }).format(date))
    })

    it('should pass the parts to the formatter', () => {
      const element = mount(ago(10 * SECOND))
      const formatter = vi.fn(({ unit, text }: { unit: string; text: string }) => (unit === 'second' ? 'just now' : text))
      new TimeAgo(element, { formatter })

      expect(element.textContent).toBe('just now')
      expect(formatter).toHaveBeenCalledWith(expect.objectContaining({ value: 0, unit: 'second', locale: 'en', text: 'now' }))
    })
  })

  describe('tooltip', () => {
    // The tooltip is created on the first hover, like every Tabler tooltip.
    const hover = (element: HTMLElement): Tooltip => {
      const label = element.querySelector('span')!
      label.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
      return Tooltip.getInstance(label)!
    }

    it('should show the full date in a Tabler tooltip, not a native title', () => {
      const date = ago(5 * MINUTE)
      const element = mount(date)
      new TimeAgo(element)

      expect(element.hasAttribute('title')).toBe(false)
      expect(hover(element)._getTitle()).toBe(new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(date))
    })

    it('should write the full date in the page language', () => {
      const date = ago(5 * MINUTE)
      const element = mount(date, '', 'pl')
      new TimeAgo(element)

      expect(hover(element)._getTitle()).toBe(new Intl.DateTimeFormat('pl', { dateStyle: 'medium', timeStyle: 'short' }).format(date))
    })

    it('should show a title the markup brought instead', () => {
      const element = mount(ago(5 * MINUTE), 'title="Published"')
      new TimeAgo(element)

      expect(element.hasAttribute('title')).toBe(false)
      expect(hover(element)._getTitle()).toBe('Published')
    })

    it('should bring the markup title back on dispose', () => {
      const element = mount(ago(5 * MINUTE), 'title="Published"')
      new TimeAgo(element).dispose()

      expect(element.getAttribute('title')).toBe('Published')
    })

    it('should show no tooltip for an empty title', () => {
      const element = mount(ago(5 * MINUTE), 'title=""')
      new TimeAgo(element)

      expect(hover(element)._isWithContent()).toBe(false)
    })
  })

  describe('live', () => {
    it('should keep the text current', () => {
      const element = mount(ago(10 * SECOND))
      new TimeAgo(element)
      expect(element.textContent).toBe('now')

      vi.advanceTimersByTime(MINUTE)
      expect(element.textContent).toBe('1 minute ago')
    })

    it('should not change the text with live off', () => {
      const element = mount(ago(10 * SECOND), 'data-bs-live="false"')
      new TimeAgo(element)

      vi.advanceTimersByTime(5 * MINUTE)
      expect(element.textContent).toBe('now')
    })

    it('should stop updating an element removed from the page', () => {
      const element = mount(ago(10 * SECOND))
      const render = vi.spyOn(new TimeAgo(element), '_render')

      element.remove()
      vi.advanceTimersByTime(MINUTE)
      vi.advanceTimersByTime(MINUTE)

      expect(render).not.toHaveBeenCalled()
    })
  })

  describe('update', () => {
    it('should show the new date', () => {
      const element = mount(ago(5 * MINUTE))
      const instance = new TimeAgo(element)

      instance.update(ago(3 * DAY))

      expect(element.textContent).toBe('3 days ago')
    })
  })

  describe('dispose', () => {
    it('should bring back the server text', () => {
      const element = mount(ago(5 * MINUTE))
      const instance = new TimeAgo(element)

      instance.dispose()

      expect(element.textContent).toBe('Server date')
      expect(TimeAgo.getInstance(element)).toBeNull()
    })

    it('should dispose the tooltip', () => {
      const element = mount(ago(5 * MINUTE))
      const instance = new TimeAgo(element)
      const label = element.querySelector('span')!
      label.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
      expect(Tooltip.getInstance(label)).not.toBeNull()

      instance.dispose()

      expect(Tooltip.getInstance(label)).toBeNull()
      expect(element.querySelector('span')).toBeNull()
    })

    it('should stop the timer', () => {
      const element = mount(ago(10 * SECOND))
      new TimeAgo(element).dispose()

      vi.advanceTimersByTime(5 * MINUTE)
      expect(element.textContent).toBe('Server date')
    })
  })
})
