import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest'
import { clearFixture, getFixture } from '../helpers/fixture'
import { init } from '../../src/init'
import Typed from '../../src/typed'

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))
// Waits for the event instead of a fixed time, since timers run late on a slow CI runner.
const once = (el: HTMLElement, name: string): Promise<CustomEvent> => new Promise((resolve) => el.addEventListener(name, (event) => resolve(event as CustomEvent), { once: true }))

describe('Typed', () => {
  let fixtureEl: HTMLElement

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  beforeEach(() => {
    fixtureEl.innerHTML = '<span id="typed">one</span>'
  })

  afterEach(() => {
    clearFixture()
  })

  const element = (): HTMLElement => fixtureEl.querySelector('#typed')!
  const output = (): HTMLElement => element().querySelector('.typed')!
  const quick = (config: Record<string, unknown> = {}): Typed => new Typed(element(), { typeSpeed: 5, backSpeed: 5, backDelay: 20, ...config })

  describe('NAME', () => {
    it('should return plugin name', () => {
      expect(Typed.NAME).toBe('typed')
    })
  })

  describe('constructor', () => {
    it('should keep the content for screen readers and hide the typed text from them', () => {
      fixtureEl.innerHTML = '<span id="typed">more <b>effective</b></span>'

      quick({ strings: ['a', 'b'] })

      const label = element().querySelector('.visually-hidden')!
      expect(label.innerHTML).toBe('more <b>effective</b>')
      expect(output().getAttribute('aria-hidden')).toBe('true')
    })

    it('should type its own text once without strings', async () => {
      const complete = once(element(), 'complete.bs.typed')

      quick()
      expect(output().textContent).toBe('')
      await complete

      expect(output().textContent).toBe('one')
    })

    it('should type every string and stop at the last one', async () => {
      const typed: string[] = []
      element().addEventListener('typed.bs.typed', (event) => typed.push((event as CustomEvent & { text: string }).text))
      const complete = once(element(), 'complete.bs.typed')

      quick({ strings: ['ab', 'cd', 'ef'] })
      await complete
      await wait(60)

      expect(typed).toEqual(['ab', 'cd', 'ef'])
      expect(output().textContent).toBe('ef')
    })

    it('should start with the first string whole when the page already shows it', () => {
      quick({ strings: ['one', 'two'], backDelay: 1000 })

      expect(output().textContent).toBe('one')
    })

    it('should read options from data attributes', () => {
      fixtureEl.innerHTML = '<span id="typed" data-bs-strings=\'["x","y"]\' data-bs-type-speed="7" data-bs-loop="true" data-bs-cursor="false">x</span>'

      const instance = new Typed(element())

      expect(instance._config.strings).toEqual(['x', 'y'])
      expect(instance._config.typeSpeed).toBe(7)
      expect(instance._config.loop).toBe(true)
      expect(output().classList.contains('typed-caret')).toBe(false)
    })

    it('should start from data-bs-toggle and data-tblr-toggle', () => {
      fixtureEl.innerHTML = '<span data-bs-toggle="typed">a</span><span data-tblr-toggle="typed" data-tblr-strings=\'["b","c"]\'>b</span>'
      init(fixtureEl)

      const [first, second] = [...fixtureEl.querySelectorAll<HTMLElement>('span[data-bs-toggle], span[data-tblr-toggle]')]
      expect(Typed.getInstance(first!)).toBeInstanceOf(Typed)
      expect(Typed.getInstance(second!)!._config.strings).toEqual(['b', 'c'])
    })

    it('should give screen readers the first string when the element is empty', () => {
      fixtureEl.innerHTML = '<span id="typed"></span>'

      const instance = quick({ strings: ['first', 'second'] })

      expect(element().querySelector('.visually-hidden')!.textContent).toBe('first')

      instance.dispose()
      expect(element().innerHTML).toBe('')
    })

    it('should do nothing without any text', () => {
      fixtureEl.innerHTML = '<span id="typed"></span>'

      quick()

      expect(element().innerHTML).toBe('')
    })

    it('should show the caret by default', () => {
      quick()

      expect(output().classList.contains('typed-caret')).toBe(true)
    })
  })

  describe('typing', () => {
    it('should keep the part shared with the next string', async () => {
      // Already in the page, so the first string is only deleted, never typed
      fixtureEl.innerHTML = '<span id="typed">more effective</span>'
      const seen = new Set<string>()
      const observer = new MutationObserver(() => seen.add(output().textContent ?? ''))
      const complete = once(element(), 'complete.bs.typed')

      quick({ strings: ['more effective', 'more efficient'] })
      observer.observe(output(), { childList: true, characterData: true, subtree: true })
      await complete
      observer.disconnect()

      expect(seen.has('more eff')).toBe(true)
      expect(seen.has('more ef')).toBe(false)
      expect(output().textContent).toBe('more efficient')
    })

    it('should delete the whole string without smartBackspace', async () => {
      const seen = new Set<string>()
      const observer = new MutationObserver(() => seen.add(output().textContent ?? ''))
      const complete = once(element(), 'complete.bs.typed')

      quick({ strings: ['more effective', 'more efficient'], smartBackspace: false })
      observer.observe(output(), { childList: true, characterData: true, subtree: true })
      await complete
      observer.disconnect()

      expect(seen.has('')).toBe(true)
    })

    it('should start again from the first string with loop', async () => {
      const typed: number[] = []
      const complete = vi.fn()
      element().addEventListener('complete.bs.typed', complete)

      const instance = quick({ strings: ['a', 'b'], loop: true })
      await new Promise<void>((resolve) => {
        element().addEventListener('typed.bs.typed', (event) => {
          typed.push((event as CustomEvent & { index: number }).index)
          if (typed.length === 3) {
            resolve()
          }
        })
      })
      instance.stop()

      expect(typed).toEqual([0, 1, 0])
      expect(complete).not.toHaveBeenCalled()
    })

    it('should delete and type a single string again with loop', async () => {
      const spy = vi.fn()
      element().addEventListener('typed.bs.typed', spy)

      const instance = quick({ loop: true })
      await once(element(), 'typed.bs.typed')
      await once(element(), 'typed.bs.typed')
      instance.stop()

      expect(spy).toHaveBeenCalledTimes(2)
    })

    it('should type an emoji as one character', async () => {
      const seen: string[] = []
      const observer = new MutationObserver(() => seen.push(output().textContent ?? ''))
      const complete = once(element(), 'complete.bs.typed')

      quick({ strings: ['a👍b'] })
      observer.observe(output(), { childList: true, characterData: true, subtree: true })
      await complete
      observer.disconnect()

      expect(seen).toEqual(['a', 'a👍', 'a👍b'])
    })

    it('should wait startDelay before the first character', async () => {
      quick({ startDelay: 80 })
      await wait(30)

      expect(output().textContent).toBe('')
    })
  })

  describe('stop and start', () => {
    it('should stop typing and go on from the same place', async () => {
      const instance = quick({ strings: ['abcdefghij'], typeSpeed: 20 })
      await wait(70)
      instance.stop()
      const stopped = output().textContent

      await wait(80)
      expect(output().textContent).toBe(stopped)
      expect(stopped).not.toBe('abcdefghij')

      const complete = once(element(), 'complete.bs.typed')
      instance.start()
      await complete

      expect(output().textContent).toBe('abcdefghij')
    })

    it('should not wait backDelay again when a deletion is resumed', async () => {
      const instance = quick({ strings: ['abcdefghij', 'x'], typeSpeed: 1, backSpeed: 30, backDelay: 400, smartBackspace: false })
      await once(element(), 'typed.bs.typed')
      // past the hold, in the middle of the deletion
      await wait(500)
      instance.stop()
      const stopped = output().textContent ?? ''
      expect(stopped.length).toBeGreaterThan(0)
      expect(stopped.length).toBeLessThan(10)

      instance.start()
      await wait(150)
      instance.stop()

      expect((output().textContent ?? '').length).toBeLessThan(stopped.length)
    })

    it('should type from the beginning when started after the end', async () => {
      const instance = quick({ strings: ['ab', 'cd'] })
      await once(element(), 'complete.bs.typed')

      const typed = once(element(), 'typed.bs.typed')
      instance.start()

      expect(output().textContent).toBe('')
      expect(((await typed) as CustomEvent & { text: string }).text).toBe('ab')
      instance.stop()
    })
  })

  describe('startDelay', () => {
    it('should not wait again when started after stop()', async () => {
      const instance = quick({ strings: ['abcdefghijklmnopqrstuvwxyz'], typeSpeed: 20, startDelay: 200 })
      await wait(260)
      instance.stop()
      const stopped = output().textContent!.length

      instance.start()
      await wait(100)
      instance.stop()

      expect(output().textContent!.length).toBeGreaterThan(stopped)
    })
  })

  describe('reduced motion', () => {
    it('should show the first string without typing', async () => {
      const spy = vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList)

      try {
        quick({ strings: ['first', 'second'] })
        await wait(60)

        expect(output().textContent).toBe('first')
        expect(output().classList.contains('typed-caret')).toBe(false)
      } finally {
        spy.mockRestore()
      }
    })
  })

  describe('dispose', () => {
    it('should put the original content back and stop the timer', async () => {
      fixtureEl.innerHTML = '<span id="typed">more <b>effective</b></span>'
      const spy = vi.fn()
      element().addEventListener('typed.bs.typed', spy)

      const instance = quick({ strings: ['abc', 'def'] })
      instance.dispose()
      await wait(80)

      expect(element().innerHTML).toBe('more <b>effective</b>')
      expect(spy).not.toHaveBeenCalled()
      expect(Typed.getInstance(element())).toBeNull()
    })

    it('should not throw when a listener disposes it', async () => {
      const instance = quick({ strings: ['a', 'b'] })
      element().addEventListener('typed.bs.typed', () => instance.dispose())

      await wait(80)

      expect(element().textContent).toBe('one')
    })
  })
})
