import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import Tour from '../../src/tour'
import EventHandler from '../../src/bootstrap/dom/event-handler'
import { clearFixture, getFixture } from '../helpers/fixture'

const MARKUP = `
  <button type="button" id="start" data-bs-toggle="tour" data-bs-target="#area">Start</button>
  <div id="area">
    <p id="one" data-bs-tour-step data-bs-tour-title="First" data-bs-tour-content="The first step">One</p>
    <p id="two" data-bs-tour-step data-bs-tour-title="Second" data-bs-tour-content="The second step" data-bs-tour-placement="top">Two</p>
    <p id="hidden" style="display: none" data-bs-tour-step data-bs-tour-title="Hidden">Hidden</p>
    <p id="three" data-tblr-tour-step data-tblr-tour-title="Third">Three</p>
  </div>`

describe('Tour', () => {
  let fixtureEl: HTMLElement

  const area = (): HTMLElement => fixtureEl.querySelector('#area')!
  const popover = (): HTMLElement | null => document.querySelector('.tour-popover')
  const text = (selector: string): string => popover()?.querySelector(selector)?.textContent ?? ''
  const button = (action: string): HTMLButtonElement => popover()!.querySelector(`[data-bs-tour-action="${action}"]`)!
  const press = (key: string): boolean => document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
  const events = (element: HTMLElement, names: string[]): Array<Record<string, unknown>> => {
    const log: Array<Record<string, unknown>> = []
    for (const name of names) {
      element.addEventListener(`${name}.bs.tour`, (event) => {
        const { index, from, completed } = event as Event & Record<string, unknown>
        log.push({ name, index, from, completed })
      })
    }

    return log
  }

  const create = (config?: Record<string, unknown>): Tour => {
    fixtureEl.innerHTML = MARKUP
    return new Tour(area(), config)
  }

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  afterEach(() => {
    for (const element of fixtureEl.querySelectorAll<HTMLElement>('*')) {
      Tour.getInstance(element)?.dispose()
    }

    clearFixture()
  })

  describe('VERSION', () => {
    it('should return plugin version', () => {
      expect(typeof Tour.VERSION).toBe('string')
    })
  })

  describe('DATA_KEY', () => {
    it('should return plugin data key', () => {
      expect(Tour.DATA_KEY).toBe('bs.tour')
    })
  })

  describe('start', () => {
    it('should show the first step, with the parts of the tour in the page', () => {
      const tour = create()
      expect(tour.isActive()).toBe(false)
      tour.start()

      expect(tour.isActive()).toBe(true)
      expect(document.querySelector('.tour-backdrop')).not.toBeNull()
      expect(document.querySelector('.tour-highlight')).not.toBeNull()
      expect(text('.tour-title')).toBe('First')
      expect(text('.tour-content')).toBe('The first step')
      expect(text('.tour-progress')).toBe('1 of 3')
      expect(button('previous').hidden).toBe(true)
      expect(button('next').textContent).toBe('Next')
    })

    it('should name the dialog by its title and its content', () => {
      create().start()
      const dialog = popover()!

      expect(dialog.getAttribute('role')).toBe('dialog')
      expect(document.getElementById(dialog.getAttribute('aria-labelledby')!)!.textContent).toBe('First')
      expect(document.getElementById(dialog.getAttribute('aria-describedby')!)!.textContent).toBe('The first step')
      expect(dialog.querySelector('.tour-close')!.getAttribute('aria-label')).toBe('Close')
    })

    it('should leave hidden steps out and read both attribute prefixes', () => {
      const tour = create()
      tour.start(2)

      expect(text('.tour-title')).toBe('Third')
      expect(text('.tour-progress')).toBe('3 of 3')
      expect(popover()!.querySelector<HTMLElement>('.tour-content')!.hidden).toBe(true)
    })

    it('should order the steps by the number in the attribute', () => {
      fixtureEl.innerHTML = '<div id="area"><p data-bs-tour-step="2" data-bs-tour-title="B">b</p><p data-bs-tour-step="1" data-bs-tour-title="A">a</p><p data-bs-tour-step="2" data-bs-tour-title="C">c</p></div>'
      const tour = new Tour(area())
      tour.start()
      expect(text('.tour-title')).toBe('A')

      tour.next()
      expect(text('.tour-title')).toBe('B')

      tour.next()
      expect(text('.tour-title')).toBe('C')
    })

    it('should put the highlight around the element, with the padding', async () => {
      const tour = create({ padding: 10, scroll: false })
      tour.start()
      await new Promise((resolve) => requestAnimationFrame(resolve))

      const rect = fixtureEl.querySelector('#one')!.getBoundingClientRect()
      const highlight = document.querySelector<HTMLElement>('.tour-highlight')!

      expect(Number.parseFloat(highlight.style.top)).toBeCloseTo(rect.top - 10, 0)
      expect(Number.parseFloat(highlight.style.width)).toBeCloseTo(rect.width + 20, 0)
      expect(Number.parseFloat(highlight.style.height)).toBeCloseTo(rect.height + 20, 0)
    })

    it('should stay on the element in a zoomed document', async () => {
      // The unit tests load no stylesheet, and the parts of a tour are fixed to the viewport
      const style = document.createElement('style')
      style.textContent = '.tour-highlight, .tour-popover { position: fixed; top: 0; left: 0; }'
      document.head.append(style)
      document.documentElement.style.zoom = '2'

      try {
        const tour = create({ padding: 0, scroll: false })
        tour.start()
        await new Promise((resolve) => requestAnimationFrame(resolve))

        const rect = fixtureEl.querySelector('#one')!.getBoundingClientRect()
        const highlight = document.querySelector<HTMLElement>('.tour-highlight')!.getBoundingClientRect()
        const dialog = popover()!.getBoundingClientRect()

        expect(highlight.top).toBeCloseTo(rect.top, 0)
        expect(highlight.left).toBeCloseTo(rect.left, 0)
        expect(highlight.width).toBeCloseTo(rect.width, 0)
        // The popover is under the element, not twice as far down
        expect(dialog.top).toBeGreaterThanOrEqual(rect.bottom)
        expect(dialog.top - rect.bottom).toBeLessThan(60)
      } finally {
        document.documentElement.style.zoom = ''
        style.remove()
      }
    })

    it('should not start with no steps, or when the start event is prevented', () => {
      fixtureEl.innerHTML = '<div id="area"></div>'
      const empty = new Tour(area(), { steps: [] })
      empty.start()
      expect(empty.isActive()).toBe(false)

      const tour = create()
      area().addEventListener('start.bs.tour', (event) => event.preventDefault())
      tour.start()
      expect(tour.isActive()).toBe(false)
      expect(popover()).toBeNull()
    })

    it('should move focus into the popover and give it back at the end', () => {
      const tour = create()
      const start = fixtureEl.querySelector<HTMLElement>('#start')!
      start.focus()
      tour.start()
      expect(document.activeElement).toBe(button('next'))

      tour.end()
      expect(document.activeElement).toBe(start)
    })

    it('should start from a trigger: for its target, or for the whole page without one', () => {
      fixtureEl.innerHTML = MARKUP
      fixtureEl.querySelector<HTMLElement>('#start')!.click()
      expect(Tour.getInstance(area())!.isActive()).toBe(true)
      Tour.getInstance(area())!.end()

      fixtureEl.innerHTML = '<button type="button" id="start" data-tblr-toggle="tour">Start</button><p data-bs-tour-step data-bs-tour-title="Anywhere">x</p>'
      fixtureEl.querySelector<HTMLElement>('#start')!.click()
      expect(text('.tour-title')).toBe('Anywhere')
    })

    it('should not fall back to the whole page for an area with no steps', () => {
      fixtureEl.innerHTML = '<div id="area"></div><p data-bs-tour-step data-bs-tour-title="Outside">x</p>'
      const tour = new Tour(area())
      tour.start()

      expect(tour.isActive()).toBe(false)
    })

    it('should leave other keydown listeners in its namespace on the document', () => {
      const spy = vi.fn()
      EventHandler.on(document, 'keydown.bs.tour', spy)

      const tour = create()
      tour.start()
      tour.end()
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }))
      EventHandler.off(document, 'keydown.bs.tour', spy)

      expect(spy).toHaveBeenCalledTimes(1)
    })

    it('should end a tour that runs when another one starts', () => {
      const first = create()
      first.start()
      fixtureEl.insertAdjacentHTML('beforeend', '<div id="other"><p data-bs-tour-step data-bs-tour-title="Other">x</p></div>')
      const second = new Tour(fixtureEl.querySelector<HTMLElement>('#other')!)
      second.start()

      expect(first.isActive()).toBe(false)
      expect(document.querySelectorAll('.tour-popover')).toHaveLength(1)
      expect(text('.tour-title')).toBe('Other')
    })

    it('should not start when the running tour refuses to end', () => {
      const first = create()
      first.start()
      area().addEventListener('end.bs.tour', (event) => event.preventDefault())
      fixtureEl.insertAdjacentHTML('beforeend', '<div id="other"><p data-bs-tour-step data-bs-tour-title="Other">x</p></div>')
      const other = fixtureEl.querySelector<HTMLElement>('#other')!
      const started = vi.fn()
      other.addEventListener('start.bs.tour', started)
      const second = new Tour(other)
      second.start()

      expect(first.isActive()).toBe(true)
      expect(second.isActive()).toBe(false)
      expect(started).not.toHaveBeenCalled()
      expect(document.querySelectorAll('.tour-popover')).toHaveLength(1)
      expect(text('.tour-title')).toBe('First')
    })
  })

  describe('steps option', () => {
    it('should take the steps from the config, and centre a step with no element', () => {
      const tour = create({
        steps: [
          { title: 'Welcome', content: 'No element here' },
          { element: '#two', title: 'Two', placement: 'end' },
          { element: '#missing', title: 'Missing' },
          { element: '#hidden', title: 'Hidden' },
        ],
      })
      tour.start()

      expect(text('.tour-title')).toBe('Welcome')
      expect(text('.tour-progress')).toBe('1 of 2')
      expect(popover()!.classList.contains('tour-popover-centered')).toBe(true)
      expect(document.querySelector<HTMLElement>('.tour-highlight')!.style.width).toBe('0px')

      tour.next()
      expect(text('.tour-title')).toBe('Two')
      expect(popover()!.classList.contains('tour-popover-centered')).toBe(false)
      expect(button('next').textContent).toBe('Done')
    })

    it('should write the text as text', () => {
      const tour = create({ steps: [{ title: '<b>Bold</b>', content: '<img src=x>' }] })
      tour.start()

      expect(popover()!.querySelector('.tour-title b, .tour-content img')).toBeNull()
      expect(text('.tour-title')).toBe('<b>Bold</b>')
      expect(text('.tour-progress')).toBe('')
    })
  })

  describe('navigation', () => {
    it('should go forward and back with the buttons', () => {
      const tour = create()
      tour.start()
      button('next').click()

      expect(text('.tour-title')).toBe('Second')
      expect(button('previous').hidden).toBe(false)
      expect(button('previous').textContent).toBe('Previous')

      button('previous').click()
      expect(text('.tour-title')).toBe('First')

      tour.goTo(2)
      expect(button('next').textContent).toBe('Done')
      tour.goTo(7)
      expect(text('.tour-title')).toBe('Third')
    })

    it('should end with the close button, and with Done on the last step', () => {
      const tour = create()
      tour.start()
      popover()!.querySelector<HTMLElement>('.tour-close')!.click()
      expect(tour.isActive()).toBe(false)
      expect(document.querySelector('.tour-backdrop, .tour-highlight, .tour-popover')).toBeNull()

      tour.start(2)
      button('next').click()
      expect(tour.isActive()).toBe(false)
    })

    it('should use the keyboard', () => {
      const tour = create()
      tour.start()
      press('ArrowRight')
      expect(text('.tour-title')).toBe('Second')

      press('ArrowLeft')
      expect(text('.tour-title')).toBe('First')

      press('Escape')
      expect(tour.isActive()).toBe(false)
    })

    it('should leave the keyboard alone when it is off', () => {
      const tour = create({ keyboard: false })
      tour.start()
      press('ArrowRight')
      press('Escape')

      expect(tour.isActive()).toBe(true)
      expect(text('.tour-title')).toBe('First')
    })

    it('should end on a click on the backdrop, unless it is static', () => {
      const tour = create()
      tour.start()
      document.querySelector<HTMLElement>('.tour-backdrop')!.click()
      expect(tour.isActive()).toBe(false)

      const fixed = create({ backdrop: 'static' })
      fixed.start()
      document.querySelector<HTMLElement>('.tour-backdrop')!.click()
      expect(fixed.isActive()).toBe(true)
    })

    it('should use the labels from the options', () => {
      const tour = create({ labelNext: 'Dalej', labelPrevious: 'Wstecz', labelDone: 'Koniec', labelClose: 'Zamknij', labelProgress: 'Krok {current} z {total}' })
      tour.start(1)

      expect(button('next').textContent).toBe('Dalej')
      expect(button('previous').textContent).toBe('Wstecz')
      expect(text('.tour-progress')).toBe('Krok 2 z 3')
      expect(popover()!.querySelector('.tour-close')!.getAttribute('aria-label')).toBe('Zamknij')

      tour.next()
      expect(button('next').textContent).toBe('Koniec')
    })

    it('should hide the progress when it is off', () => {
      const tour = create({ progress: false })
      tour.start()

      expect(text('.tour-progress')).toBe('')
    })
  })

  describe('events', () => {
    it('should fire the events of a whole tour in order', () => {
      const tour = create()
      const log = events(area(), ['start', 'step', 'shown', 'end', 'ended'])
      tour.start()
      tour.next()
      tour.next()
      tour.next()

      expect(log.map((entry) => entry.name)).toEqual(['start', 'step', 'shown', 'step', 'shown', 'step', 'shown', 'end', 'ended'])
      expect(log[1]).toMatchObject({ index: 0, from: -1 })
      expect(log[3]).toMatchObject({ index: 1, from: 0 })
      expect(log[8]).toMatchObject({ index: 2, completed: true })
    })

    it('should say that a closed tour was not completed', () => {
      const tour = create()
      const log = events(area(), ['ended'])
      tour.start()
      tour.end()

      expect(log).toEqual([{ name: 'ended', index: 0, from: undefined, completed: false }])
    })

    it('should stay on the step when the next one is prevented', () => {
      const tour = create()
      tour.start()
      area().addEventListener('step.bs.tour', (event) => event.preventDefault())
      tour.next()

      expect(text('.tour-title')).toBe('First')
    })

    it('should keep running when the end is prevented', () => {
      const tour = create()
      tour.start()
      area().addEventListener('end.bs.tour', (event) => event.preventDefault(), { once: true })
      tour.end()
      expect(tour.isActive()).toBe(true)

      tour.end()
      expect(tour.isActive()).toBe(false)
    })
  })

  describe('dispose', () => {
    it('should remove every part of a running tour', () => {
      const tour = create()
      tour.start()
      tour.dispose()

      expect(document.querySelector('.tour-backdrop, .tour-highlight, .tour-popover')).toBeNull()
      expect(press('ArrowRight')).toBe(true)
    })
  })
})
