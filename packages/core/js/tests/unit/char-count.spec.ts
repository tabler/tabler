import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest'
import { clearFixture, getFixture } from '../helpers/fixture'
import CharCount from '../../src/char-count'
import { init } from '../../src/init'

describe('CharCount', () => {
  let fixtureEl: HTMLElement

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  beforeEach(() => {
    vi.useFakeTimers()
    fixtureEl.innerHTML = `
      <form>
        <label for="bio">Bio <span class="char-count" data-bs-char-count></span></label>
        <textarea id="bio" maxlength="20">Hello</textarea>
      </form>`
  })

  afterEach(() => {
    vi.useRealTimers()
    clearFixture()
  })

  const counter = (): HTMLElement => fixtureEl.querySelector('.char-count')!
  const field = (): HTMLTextAreaElement => fixtureEl.querySelector('textarea, input')!
  const live = (): HTMLElement | null => fixtureEl.querySelector('[aria-live]')

  const type = (value: string): void => {
    field().value = value
    field().dispatchEvent(new Event('input', { bubbles: true }))
  }

  it('should return plugin name', () => {
    expect(CharCount.NAME).toBe('char-count')
  })

  describe('count', () => {
    it('should show the initial value and follow typing', () => {
      new CharCount(counter())
      expect(counter().textContent).toBe('5/20')

      type('Hello world')
      expect(counter().textContent).toBe('11/20')
    })

    it('should count like the native maxlength', () => {
      new CharCount(counter())
      type('👍')
      expect(counter().textContent).toBe('2/20')
    })

    it('should show only the count without a limit, also with a custom format', () => {
      field().removeAttribute('maxlength')
      new CharCount(counter(), { format: '{remaining} left' })
      expect(counter().textContent).toBe('5')
    })

    it('should fill a custom format', () => {
      counter().dataset.bsFormat = '{remaining} of {max} left'
      new CharCount(counter())
      expect(counter().textContent).toBe('15 of 20 left')
    })

    it('should mark a soft limit only when it is exceeded', () => {
      field().removeAttribute('maxlength')
      counter().dataset.bsMax = '5'
      new CharCount(counter())
      expect(counter().textContent).toBe('5/5')
      expect(counter().classList.contains('char-count-over')).toBe(false)

      type('Hello!')
      expect(counter().textContent).toBe('6/5')
      expect(counter().classList.contains('char-count-over')).toBe(true)

      type('Hi')
      expect(counter().classList.contains('char-count-over')).toBe(false)
    })

    it('should prefer max over maxlength', () => {
      new CharCount(counter(), { max: 10 })
      expect(counter().textContent).toBe('5/10')
    })

    it('should refresh after a form reset', () => {
      new CharCount(counter())
      type('Hello world')
      fixtureEl.querySelector('form')!.reset()
      vi.runAllTimers()
      expect(counter().textContent).toBe('5/20')
    })

    it('should refresh on update() after the value was set from code', () => {
      const instance = new CharCount(counter())
      field().value = 'Hi'
      instance.update()
      expect(counter().textContent).toBe('2/20')
    })
  })

  describe('field lookup', () => {
    it('should find a field nested in the label', () => {
      fixtureEl.innerHTML = '<label>Name <span class="char-count"></span><input maxlength="8" value="Ada"></label>'
      new CharCount(counter())
      expect(counter().textContent).toBe('3/8')
    })

    it('should take the nearest preceding field in the parent', () => {
      fixtureEl.innerHTML = '<div><input value="a"><input value="bb"><span class="char-count"></span><input value="ccc"></div>'
      new CharCount(counter())
      expect(counter().textContent).toBe('2')
    })

    it('should skip fields that maxlength does not apply to', () => {
      fixtureEl.innerHTML = '<div><span class="char-count"></span><input type="hidden" value="a"><input type="checkbox"><input type="text" value="ccc"></div>'
      new CharCount(counter())
      expect(counter().textContent).toBe('3')
    })

    it('should use the input option', () => {
      fixtureEl.innerHTML = '<input id="far" value="abcd"><p><span class="char-count" data-bs-input="#far"></span></p>'
      new CharCount(counter())
      expect(counter().textContent).toBe('4')
    })

    it('should leave the counter alone without a field', () => {
      fixtureEl.innerHTML = '<p><span class="char-count">0/20</span></p>'
      const instance = new CharCount(counter())
      instance.update()
      expect(counter().textContent).toBe('0/20')
      expect(counter().hasAttribute('aria-hidden')).toBe(false)
      expect(() => instance.dispose()).not.toThrow()
    })
  })

  describe('event', () => {
    it('should fire only when the count changes, with the numbers', () => {
      new CharCount(counter())
      const onChange = vi.fn()
      counter().addEventListener('change.bs.char-count', onChange)

      type('Hello')
      expect(onChange).not.toHaveBeenCalled()

      type('Hello!')
      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange.mock.calls[0][0]).toMatchObject({ count: 6, max: 20, remaining: 14 })
    })

    it('should survive a listener that disposes the counter', () => {
      const instance = new CharCount(counter())
      counter().addEventListener('change.bs.char-count', () => instance.dispose())
      expect(() => {
        type('Hello!')
        vi.runAllTimers()
      }).not.toThrow()
    })
  })

  describe('accessibility', () => {
    it('should hide the counter and keep the live region out of the label', () => {
      new CharCount(counter())
      expect(counter().getAttribute('aria-hidden')).toBe('true')
      expect(live()!.closest('label')).toBeNull()
      expect(live()!.textContent).toBe('')
    })

    it('should announce near the limit, once typing pauses', () => {
      new CharCount(counter())
      type('x'.repeat(17))
      vi.advanceTimersByTime(1000)
      expect(live()!.textContent).toBe('')

      type('x'.repeat(18))
      vi.advanceTimersByTime(500)
      type('x'.repeat(19))
      vi.advanceTimersByTime(999)
      expect(live()!.textContent).toBe('')

      vi.advanceTimersByTime(1)
      expect(live()!.textContent).toBe('Characters left: 1')
    })

    it('should announce characters over a soft limit, with partial messages', () => {
      field().removeAttribute('maxlength')
      new CharCount(counter(), { max: 5, messages: { over: 'Za dużo o {over}' } })
      type('x'.repeat(8))
      vi.advanceTimersByTime(1000)
      expect(live()!.textContent).toBe('Za dużo o 3')

      type('x'.repeat(5))
      vi.advanceTimersByTime(1000)
      expect(live()!.textContent).toBe('Characters left: 0')
    })
  })

  describe('data api', () => {
    it('should start from both attribute spellings', () => {
      fixtureEl.innerHTML = `
        <div><input value="abc"><span data-bs-char-count data-bs-max="5"></span></div>
        <div><input value="abc"><span data-tblr-char-count data-tblr-max="6"></span></div>`
      init(fixtureEl)
      expect([...fixtureEl.querySelectorAll('[data-bs-char-count], [data-tblr-char-count]')].map((el) => el.textContent)).toEqual(['3/5', '3/6'])
    })
  })

  describe('dispose', () => {
    it('should stop counting and put the markup back', () => {
      const instance = new CharCount(counter())
      type('x'.repeat(19))
      instance.dispose()
      vi.runAllTimers()

      type('x')
      expect(counter().textContent).toBe('19/20')
      expect(counter().hasAttribute('aria-hidden')).toBe(false)
      expect(live()).toBeNull()
      expect(CharCount.getInstance(counter())).toBeNull()
    })
  })
})
