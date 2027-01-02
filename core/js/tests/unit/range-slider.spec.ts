import { describe, it, expect, beforeAll, afterEach } from 'vitest'
import { clearFixture, getFixture } from '../helpers/fixture'
import RangeSlider from '../../src/range-slider'

const range = (value: number, attributes = ''): string => `<input type="range" class="form-range" min="0" max="100" step="10" value="${value}" ${attributes} />`

describe('RangeSlider', () => {
  let fixtureEl: HTMLElement

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  afterEach(() => {
    clearFixture()
  })

  const wrapper = (): HTMLElement => fixtureEl.querySelector('.range-slider')!
  const inputs = (): HTMLInputElement[] => Array.from(fixtureEl.querySelectorAll('input'))

  const slide = (input: HTMLInputElement, value: number): void => {
    input.value = String(value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }

  const twoHandles = (attributes = ''): RangeSlider => {
    fixtureEl.innerHTML = `<div class="range-slider" ${attributes}>${range(20)}${range(70)}</div>`
    return new RangeSlider(wrapper())
  }

  describe('NAME', () => {
    it('should return the plugin name', () => {
      expect(RangeSlider.NAME).toBe('rangeSlider')
    })
  })

  describe('constructor', () => {
    it('should wrap a bare input and fill the track up to the handle', () => {
      fixtureEl.innerHTML = range(40)
      const input = inputs()[0]
      new RangeSlider(input)

      expect(wrapper()).not.toBeNull()
      expect(input.parentElement).toBe(wrapper())
      expect(wrapper().style.getPropertyValue('--tblr-range-slider-to')).toBe('0.4')
      expect(wrapper().style.getPropertyValue('--tblr-range-slider-from')).toBe('')
    })

    it('should paint the fill between two handles', () => {
      twoHandles()

      expect(wrapper().style.getPropertyValue('--tblr-range-slider-from')).toBe('0.2')
      expect(wrapper().style.getPropertyValue('--tblr-range-slider-to')).toBe('0.7')
    })

    it('should be created from the data API with either prefix', async () => {
      fixtureEl.innerHTML = `<div class="range-slider" data-tblr-toggle="range-slider">${range(30)}</div>`
      const { init } = await import('../../src/init')
      init(fixtureEl)

      expect(RangeSlider.getInstance(wrapper())).toBeInstanceOf(RangeSlider)
      expect(wrapper().style.getPropertyValue('--tblr-range-slider-to')).toBe('0.3')
    })
  })

  describe('handles', () => {
    it('should keep the lower handle below the upper one', () => {
      twoHandles()
      const [lower, upper] = inputs()

      slide(lower, 90)
      expect(lower.value).toBe('70')

      slide(upper, 10)
      expect(upper.value).toBe('70')
    })

    it('should draw the handle moved last on top', () => {
      twoHandles()
      const [lower, upper] = inputs()

      slide(lower, 50)
      expect(lower.style.zIndex).toBe('1')
      expect(upper.style.zIndex).toBe('')
    })

    it('should fire update with the values', () => {
      const slider = twoHandles()
      let detail: unknown = null
      wrapper().addEventListener('update.bs.rangeSlider', (event) => {
        detail = (event as Event & { value: unknown }).value
      })

      slide(inputs()[1], 80)
      expect(detail).toEqual([20, 80])
      expect(slider.getValue()).toEqual([20, 80])
    })
  })

  describe('setValue', () => {
    it('should set a single value', () => {
      fixtureEl.innerHTML = range(40)
      const slider = new RangeSlider(inputs()[0])

      slider.setValue(60)
      expect(slider.getValue()).toBe(60)
      expect(wrapper().style.getPropertyValue('--tblr-range-slider-to')).toBe('0.6')
    })

    it('should move both handles past each other', () => {
      const slider = twoHandles()

      slider.setValue([80, 90])
      expect(slider.getValue()).toEqual([80, 90])

      slider.setValue([0, 10])
      expect(slider.getValue()).toEqual([0, 10])
    })
  })

  describe('tooltip', () => {
    it('should render a tooltip with the value after each input', () => {
      twoHandles('data-bs-tooltip="true" data-bs-suffix="%"')
      const tooltips = Array.from(fixtureEl.querySelectorAll<HTMLElement>('.range-slider-tooltip'))

      expect(tooltips).toHaveLength(2)
      expect(inputs()[0].nextElementSibling).toBe(tooltips[0])
      expect(tooltips.map((tooltip) => tooltip.textContent)).toEqual(['20%', '70%'])
      expect(tooltips[1].style.getPropertyValue('--tblr-range-slider-position')).toBe('0.7')
      expect(tooltips[0].classList.contains('show')).toBe(false)
    })

    it('should keep the tooltip shown with "always"', () => {
      twoHandles('data-bs-tooltip="always"')
      expect(fixtureEl.querySelector('.range-slider-tooltip')!.classList.contains('show')).toBe(true)
    })
  })

  describe('ticks', () => {
    it('should render a tick every N values', () => {
      twoHandles('data-bs-ticks="25"')
      const ticks = Array.from(fixtureEl.querySelectorAll<HTMLElement>('.range-slider-tick'))

      expect(ticks.map((tick) => tick.textContent)).toEqual(['0', '25', '50', '75', '100'])
      expect(ticks[1].style.getPropertyValue('--tblr-range-slider-position')).toBe('0.25')
    })

    it('should read the ticks from a datalist', () => {
      fixtureEl.innerHTML = `<div class="range-slider">${range(40, 'list="marks"')}</div><datalist id="marks"><option value="0" label="Low"></option><option value="100"></option></datalist>`
      new RangeSlider(wrapper())

      const ticks = Array.from(fixtureEl.querySelectorAll('.range-slider-tick'))
      expect(ticks.map((tick) => tick.textContent)).toEqual(['Low', '100'])
    })

    it('should leave the labels out with tickLabels false', () => {
      twoHandles('data-bs-ticks="50" data-bs-tick-labels="false"')
      expect(fixtureEl.querySelector('.range-slider-tick')!.textContent).toBe('')
    })
  })

  describe('output', () => {
    it('should write the values into the output element', () => {
      fixtureEl.innerHTML = `<div class="range-slider" data-bs-output="#price" data-bs-prefix="$">${range(20)}${range(70)}</div><span id="price"></span>`
      new RangeSlider(wrapper())

      expect(fixtureEl.querySelector('#price')!.textContent).toBe('$20 – $70')
      slide(inputs()[0], 40)
      expect(fixtureEl.querySelector('#price')!.textContent).toBe('$40 – $70')
    })

    it('should name the value for screen readers with a format', () => {
      fixtureEl.innerHTML = `<div class="range-slider">${range(20)}</div>`
      new RangeSlider(wrapper(), { format: (value: number) => `${value} kg` })

      expect(inputs()[0].getAttribute('aria-valuetext')).toBe('20 kg')
    })
  })

  describe('dispose', () => {
    it('should unwrap a bare input and remove what it rendered', () => {
      fixtureEl.innerHTML = range(40)
      const input = inputs()[0]
      const slider = new RangeSlider(input, { tooltip: true, ticks: 50 })

      slider.dispose()

      expect(input.parentElement).toBe(fixtureEl)
      expect(fixtureEl.querySelector('.range-slider, .range-slider-tooltip, .range-slider-ticks')).toBeNull()
    })

    it('should stop listening to the inputs', () => {
      const slider = twoHandles()
      slider.dispose()

      slide(inputs()[0], 90)
      expect(inputs()[0].value).toBe('90')
      expect(wrapper().style.getPropertyValue('--tblr-range-slider-from')).toBe('')
    })
  })
})
