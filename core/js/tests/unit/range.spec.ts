import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import Range from '../../src/bootstrap/range'
import { clearFixture, createEvent, getFixture } from '../helpers/fixture'

const FILL = '--tblr-range-fill'

describe('Range', () => {
  let fixtureEl: HTMLElement

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  afterEach(() => {
    vi.useRealTimers()
    clearFixture()
  })

  const getRangeHtml = (wrapperAttributes = '', inputAttributes = 'min="0" max="100" value="50"'): string => `
    <div class="form-range" ${wrapperAttributes}>
      <input type="range" class="form-range-input" ${inputAttributes}>
    </div>
  `

  const getTicksHtml = (): string => `
    <div class="form-range">
      <input type="range" class="form-range-input" min="0" max="100" value="50" list="ticksList">
    </div>
    <datalist id="ticksList">
      <option value="0" label="Low"></option>
      <option value="10"></option>
      <option value="100" label="High"></option>
    </datalist>
  `

  const wrapper = (): HTMLElement => fixtureEl.querySelector<HTMLElement>('.form-range')!
  const input = (): HTMLInputElement => fixtureEl.querySelector<HTMLInputElement>('.form-range-input')!
  const fill = (): string => wrapper().style.getPropertyValue(FILL)
  const bubbleText = (): string | null | undefined => fixtureEl.querySelector('.form-range-bubble .tooltip-inner')?.textContent

  describe('VERSION', () => {
    it('should return plugin version', () => {
      expect(typeof Range.VERSION).toBe('string')
    })
  })

  describe('DATA_KEY', () => {
    it('should return plugin data key', () => {
      expect(Range.DATA_KEY).toBe('bs.range')
    })
  })

  describe('Default', () => {
    it('should return default config', () => {
      expect(Range.Default).toEqual({ bubble: false, formatter: null })
    })
  })

  describe('DefaultType', () => {
    it('should return default type config', () => {
      expect(Object.keys(Range.DefaultType)).toEqual(['bubble', 'formatter'])
    })
  })

  describe('constructor', () => {
    it('should take care of element either passed as a CSS selector or DOM element', () => {
      fixtureEl.innerHTML = getRangeHtml()

      const rangeBySelector = new Range('.form-range')
      expect(rangeBySelector._element).toEqual(wrapper())

      rangeBySelector.dispose()

      const rangeByElement = new Range(wrapper())
      expect(rangeByElement._element).toEqual(wrapper())
    })

    it('should find the range input inside the wrapper', () => {
      fixtureEl.innerHTML = getRangeHtml()

      expect(new Range(wrapper())._input).toEqual(input())
    })

    it('should set the fill custom property on init', () => {
      fixtureEl.innerHTML = getRangeHtml()
      new Range(wrapper())

      expect(fill()).toBe('0.5')
    })

    it('should honor min and max when computing the fill ratio', () => {
      fixtureEl.innerHTML = getRangeHtml('', 'min="0" max="200" value="50"')
      new Range(wrapper())

      expect(fill()).toBe('0.25')
    })

    it('should use 0 and 100 when min and max are not set', () => {
      fixtureEl.innerHTML = getRangeHtml('', 'value="30"')
      new Range(wrapper())

      expect(fill()).toBe('0.3')
    })

    it('should honor a negative min and a fractional step', () => {
      fixtureEl.innerHTML = getRangeHtml('', 'min="-1" max="1" step="0.5" value="0.5"')
      new Range(wrapper())

      expect(fill()).toBe('0.75')
    })

    it('should not divide by zero when max is not above min', () => {
      fixtureEl.innerHTML = getRangeHtml('', 'min="5" max="5" value="5"')
      new Range(wrapper())

      expect(fill()).toBe('0')
    })

    it('should compute the same ratio in a right-to-left document', () => {
      fixtureEl.innerHTML = `<div dir="rtl">${getRangeHtml('data-bs-bubble', 'min="0" max="100" value="20"')}</div>`
      new Range(wrapper())

      // The stylesheet mirrors the fill, the bubble and the ticks; the ratio stays a share of min → max
      expect(fill()).toBe('0.2')
      expect(bubbleText()).toBe('20')
    })

    it('should do nothing when there is no range input', () => {
      fixtureEl.innerHTML = '<div class="form-range"></div>'
      const range = new Range(wrapper())

      expect(range._input).toBeNull()
      expect(fill()).toBe('')
      expect(() => range.update()).not.toThrow()
      expect(() => range.dispose()).not.toThrow()
    })
  })

  describe('data API', () => {
    it('should create an instance for every wrapper, and leave a plain input alone', async () => {
      fixtureEl.innerHTML = `${getRangeHtml('data-bs-bubble')}<input type="range" class="form-range" id="plain" value="40">`
      const { init } = await import('../../src/init')
      init(fixtureEl)

      const plain = fixtureEl.querySelector<HTMLInputElement>('#plain')!

      expect(Range.getInstance(wrapper())).toBeInstanceOf(Range)
      expect(fill()).toBe('0.5')
      expect(bubbleText()).toBe('50')
      expect(Range.getInstance(plain)).toBeNull()
      expect(plain.style.getPropertyValue(FILL)).toBe('')
      expect(plain.nextElementSibling).toBeNull()
    })

    it('should read the bubble option with either prefix', async () => {
      fixtureEl.innerHTML = getRangeHtml('data-tblr-bubble')
      const { init } = await import('../../src/init')
      init(fixtureEl)

      expect(bubbleText()).toBe('50')
    })

    it('should not show a bubble for data-bs-bubble="false"', () => {
      fixtureEl.innerHTML = getRangeHtml('data-bs-bubble="false"')
      new Range(wrapper())

      expect(fixtureEl.querySelector('.form-range-bubble')).toBeNull()
    })
  })

  describe('update', () => {
    it('should update the fill on input', () => {
      fixtureEl.innerHTML = getRangeHtml()
      new Range(wrapper())

      input().value = '75'
      input().dispatchEvent(createEvent('input'))

      expect(fill()).toBe('0.75')
    })

    it('should update the fill on change', () => {
      fixtureEl.innerHTML = getRangeHtml()
      new Range(wrapper())

      input().value = '10'
      input().dispatchEvent(createEvent('change'))

      expect(fill()).toBe('0.1')
    })

    it('should read a value set from script when update() is called', () => {
      fixtureEl.innerHTML = getRangeHtml('data-bs-bubble')
      const range = new Range(wrapper())

      input().value = '20'
      expect(fill()).toBe('0.5')

      range.update()

      expect(fill()).toBe('0.2')
      expect(bubbleText()).toBe('20')
    })

    it('should read changed min and max when update() is called', () => {
      fixtureEl.innerHTML = getRangeHtml()
      const range = new Range(wrapper())

      input().max = '200'
      range.update()

      expect(fill()).toBe('0.25')
    })

    it('should follow a form reset', () => {
      vi.useFakeTimers()
      fixtureEl.innerHTML = `<form>${getRangeHtml('data-bs-bubble')}</form>`
      new Range(wrapper())

      input().value = '90'
      input().dispatchEvent(createEvent('input'))
      expect(fill()).toBe('0.9')

      fixtureEl.querySelector('form')!.reset()
      vi.runAllTimers()

      // Firefox and WebKit empty the `<output>` on reset; the bubble gets its arrow and text back
      expect(input().value).toBe('50')
      expect(fill()).toBe('0.5')
      expect(bubbleText()).toBe('50')
      expect(fixtureEl.querySelector('.form-range-bubble')!.children.length).toBe(2)
    })
  })

  describe('bubble', () => {
    it('should create a tooltip-based value bubble when enabled', () => {
      fixtureEl.innerHTML = getRangeHtml('data-bs-bubble')
      new Range(wrapper())

      const bubble = fixtureEl.querySelector<HTMLElement>('.form-range-bubble')!

      expect(bubble.tagName).toBe('OUTPUT')
      expect(bubble.className).toBe('form-range-bubble tooltip bs-tooltip-top show')
      expect(bubble.getAttribute('aria-hidden')).toBe('true')
      expect(bubble.previousElementSibling).toBe(input())
      expect(bubble.querySelector('.tooltip-arrow')).not.toBeNull()
      expect(bubbleText()).toBe('50')
    })

    it('should create a bubble from the constructor option', () => {
      fixtureEl.innerHTML = getRangeHtml()
      new Range(wrapper(), { bubble: true })

      expect(bubbleText()).toBe('50')
    })

    it('should not create a bubble by default', () => {
      fixtureEl.innerHTML = getRangeHtml()
      new Range(wrapper())

      expect(fixtureEl.querySelector('.form-range-bubble')).toBeNull()
    })

    it('should update the bubble text on input', () => {
      fixtureEl.innerHTML = getRangeHtml('data-bs-bubble')
      new Range(wrapper())

      input().value = '80'
      input().dispatchEvent(createEvent('input'))

      expect(bubbleText()).toBe('80')
    })

    it('should format the bubble text with a custom formatter', () => {
      fixtureEl.innerHTML = getRangeHtml('data-bs-bubble')
      new Range(wrapper(), { formatter: (value) => `${value}%` })

      expect(bubbleText()).toBe('50%')
    })

    it('should write the formatted text to aria-valuetext and remove it on dispose', () => {
      fixtureEl.innerHTML = getRangeHtml()
      const range = new Range(wrapper(), { formatter: (value) => `${value}%` })

      expect(input().getAttribute('aria-valuetext')).toBe('50%')

      input().value = '70'
      input().dispatchEvent(createEvent('input'))

      expect(input().getAttribute('aria-valuetext')).toBe('70%')

      range.dispose()

      expect(input().hasAttribute('aria-valuetext')).toBe(false)
    })

    it('should not set aria-valuetext without a formatter', () => {
      fixtureEl.innerHTML = getRangeHtml('data-bs-bubble')
      new Range(wrapper())

      expect(input().hasAttribute('aria-valuetext')).toBe(false)
    })

    it('should leave an aria-valuetext of the author alone', () => {
      fixtureEl.innerHTML = getRangeHtml('', 'min="0" max="100" value="50" aria-valuetext="half"')
      const range = new Range(wrapper(), { formatter: (value) => `${value}%` })

      expect(input().getAttribute('aria-valuetext')).toBe('half')

      range.dispose()

      expect(input().getAttribute('aria-valuetext')).toBe('half')
    })

    it('should reject an option of the wrong type', () => {
      fixtureEl.innerHTML = getRangeHtml()

      expect(() => new Range(wrapper(), { formatter: 'percent' })).toThrow(TypeError)
    })
  })

  describe('ticks', () => {
    it('should render a tick for each datalist option', () => {
      fixtureEl.innerHTML = getTicksHtml()
      new Range(wrapper())

      const ticks = fixtureEl.querySelector<HTMLElement>('.form-range-ticks')!

      expect(ticks.parentElement).toBe(wrapper())
      expect(ticks.getAttribute('aria-hidden')).toBe('true')
      expect(ticks.querySelectorAll('.form-range-tick').length).toBe(3)
    })

    it('should place each tick on a grid line via grid-template-columns (handles uneven values)', () => {
      fixtureEl.innerHTML = getTicksHtml()
      new Range(wrapper())

      // datalist values 0/10/100 -> gaps between 0, 0, .1, 1 and 1
      expect(fixtureEl.querySelector<HTMLElement>('.form-range-ticks')!.style.gridTemplateColumns).toBe('0fr 0.1fr 0.9fr 0fr')

      const ticks = fixtureEl.querySelectorAll<HTMLElement>('.form-range-tick')
      expect(ticks[0].style.gridColumnStart).toBe('2')
      expect(ticks[1].style.gridColumnStart).toBe('3')
      expect(ticks[2].style.gridColumnStart).toBe('4')
    })

    it('should render labels from the option label only', () => {
      fixtureEl.innerHTML = getTicksHtml()
      new Range(wrapper())

      const labels = fixtureEl.querySelectorAll('.form-range-tick-label')
      expect(labels.length).toBe(2)
      expect(labels[0].textContent).toBe('Low')
      expect(labels[1].textContent).toBe('High')
    })

    it('should sort the options, skip the ones without a number and keep the rest inside the track', () => {
      fixtureEl.innerHTML = `
        <div class="form-range">
          <input type="range" class="form-range-input" min="0" max="100" value="50" list="looseList">
        </div>
        <datalist id="looseList">
          <option value="150" label="Over"></option>
          <option value="none"></option>
          <option value="50" label="Half"></option>
        </datalist>
      `
      new Range(wrapper())

      expect(fixtureEl.querySelector<HTMLElement>('.form-range-ticks')!.style.gridTemplateColumns).toBe('0.5fr 0.5fr 0fr')
      expect([...fixtureEl.querySelectorAll('.form-range-tick-label')].map((label) => label.textContent)).toEqual(['Half', 'Over'])
    })

    it('should build the ticks again when update() is called', () => {
      fixtureEl.innerHTML = getTicksHtml()
      const range = new Range(wrapper())
      const ticks = (): HTMLElement[] => [...fixtureEl.querySelectorAll<HTMLElement>('.form-range-ticks')]

      expect(ticks()[0].style.gridTemplateColumns).toBe('0fr 0.1fr 0.9fr 0fr')

      input().max = '200'
      fixtureEl.querySelector('datalist')!.innerHTML = '<option value="50"></option>'
      range.update()

      expect(ticks()).toHaveLength(1)
      expect(ticks()[0].querySelectorAll('.form-range-tick')).toHaveLength(1)
      expect(ticks()[0].style.gridTemplateColumns).toBe('0.25fr 0.75fr')

      fixtureEl.querySelector('datalist')!.innerHTML = ''
      range.update()

      expect(ticks()).toHaveLength(0)
    })

    it('should do nothing when there is no linked datalist', () => {
      fixtureEl.innerHTML = getRangeHtml()
      const range = new Range(wrapper())

      expect(range._ticks).toBeNull()
      expect(fixtureEl.querySelector('.form-range-ticks')).toBeNull()
    })

    it('should do nothing when the datalist has no numeric option', () => {
      fixtureEl.innerHTML = `${getRangeHtml('', 'value="50" list="emptyList"')}<datalist id="emptyList"><option value="low"></option></datalist>`
      new Range(wrapper())

      expect(fixtureEl.querySelector('.form-range-ticks')).toBeNull()
    })
  })

  describe('events', () => {
    it('should trigger a changed event with the current value', () => {
      fixtureEl.innerHTML = getRangeHtml()
      new Range(wrapper())

      const values: number[] = []
      input().addEventListener('changed.bs.range', (event) => void values.push((event as Event & { value: number }).value))

      input().value = '90'
      input().dispatchEvent(createEvent('input'))

      expect(values).toEqual([90])
    })
  })

  describe('dispose', () => {
    it('should dispose the instance and remove decorations', () => {
      fixtureEl.innerHTML = `<form>${getTicksHtml()}</form>`
      const range = new Range(wrapper(), { bubble: true })

      expect(Range.getInstance(wrapper())).not.toBeNull()
      expect(fixtureEl.querySelector('.form-range-bubble')).not.toBeNull()
      expect(fixtureEl.querySelector('.form-range-ticks')).not.toBeNull()

      range.dispose()

      expect(Range.getInstance(wrapper())).toBeNull()
      expect(fixtureEl.querySelector('.form-range-bubble')).toBeNull()
      expect(fixtureEl.querySelector('.form-range-ticks')).toBeNull()
      expect(fill()).toBe('')
    })

    it('should stop listening to the input and to the form', () => {
      vi.useFakeTimers()
      fixtureEl.innerHTML = `<form>${getRangeHtml()}</form>`
      const range = new Range(wrapper())
      const changed = vi.fn()
      input().addEventListener('changed.bs.range', changed)

      range.dispose()

      input().value = '10'
      input().dispatchEvent(createEvent('input'))
      input().dispatchEvent(createEvent('change'))
      fixtureEl.querySelector('form')!.reset()
      vi.runAllTimers()

      expect(changed).not.toHaveBeenCalled()
      expect(fill()).toBe('')
    })

    it('should not update after a reset when it was disposed in between', () => {
      vi.useFakeTimers()
      fixtureEl.innerHTML = `<form>${getRangeHtml()}</form>`
      const range = new Range(wrapper())

      fixtureEl.querySelector('form')!.reset()
      range.dispose()

      expect(() => vi.runAllTimers()).not.toThrow()
      expect(fill()).toBe('')
    })
  })

  describe('getInstance', () => {
    it('should return range instance', () => {
      fixtureEl.innerHTML = getRangeHtml()
      const range = new Range(wrapper())

      expect(Range.getInstance(wrapper())).toEqual(range)
      expect(Range.getInstance(wrapper())).toBeInstanceOf(Range)
    })

    it('should return null when there is no instance', () => {
      fixtureEl.innerHTML = '<div></div>'

      expect(Range.getInstance(fixtureEl.querySelector<HTMLElement>('div')!)).toBeNull()
    })
  })

  describe('getOrCreateInstance', () => {
    it('should return existing instance', () => {
      fixtureEl.innerHTML = getRangeHtml()
      const range = new Range(wrapper())

      expect(Range.getOrCreateInstance(wrapper())).toEqual(range)
    })

    it('should create new instance when none exists', () => {
      fixtureEl.innerHTML = getRangeHtml()

      expect(Range.getInstance(wrapper())).toBeNull()
      expect(Range.getOrCreateInstance(wrapper())).toBeInstanceOf(Range)
    })
  })
})
