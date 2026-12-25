import { describe, it, expect, beforeAll, afterEach } from 'vitest'
import Signature from '../../src/signature'
import { clearFixture, getFixture } from '../helpers/fixture'

const PIXEL = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='

const MARKUP = `
  <div class="signature" data-bs-toggle="signature">
    <button type="button" id="clear" data-bs-signature-action="clear">Clear</button>
    <button type="button" id="undo" data-tblr-signature-action="undo">Undo</button>
    <canvas style="display: block; width: 300px; height: 150px; color: rgb(10, 20, 30)"></canvas>
    <input type="hidden" name="signature">
  </div>`

describe('Signature', () => {
  let fixtureEl: HTMLElement

  const el = (): HTMLElement => fixtureEl.querySelector('.signature')!
  const canvas = (): HTMLCanvasElement => fixtureEl.querySelector('canvas')!
  const input = (): HTMLInputElement => fixtureEl.querySelector('input')!

  const pointer = (type: string, x: number, y: number, init: PointerEventInit & { time?: number } = {}): PointerEvent => {
    const box = canvas().getBoundingClientRect()
    const { time, ...rest } = init
    const event = new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, button: 0, clientX: box.left + x, clientY: box.top + y, ...rest })

    if (time !== undefined) {
      Object.defineProperty(event, 'timeStamp', { value: time })
    }

    canvas().dispatchEvent(event)
    return event
  }

  // Draws one stroke through the points, 10 ms apart unless the gap is given
  const draw = (points: Array<[number, number]>, init: PointerEventInit = {}, gap = 10): void => {
    for (const [index, [x, y]] of points.entries()) {
      pointer(index === 0 ? 'pointerdown' : 'pointermove', x, y, { ...init, time: index * gap })
    }

    const [x, y] = points.at(-1)!
    pointer('pointerup', x, y, { ...init, time: points.length * gap })
  }

  // How many pixels of the canvas have anything on them
  const painted = (): number => {
    const { width, height } = canvas()
    const { data } = canvas().getContext('2d')!.getImageData(0, 0, width, height)
    let count = 0

    for (let index = 3; index < data.length; index += 4) {
      if (data[index] > 0) {
        count++
      }
    }

    return count
  }

  const create = (config?: Record<string, unknown>): Signature => {
    fixtureEl.innerHTML = MARKUP
    return new Signature(el(), config)
  }

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  afterEach(() => {
    clearFixture()
    document.documentElement.removeAttribute('data-bs-theme')
  })

  describe('VERSION', () => {
    it('should return plugin version', () => {
      expect(typeof Signature.VERSION).toBe('string')
    })
  })

  describe('DATA_KEY', () => {
    it('should return plugin data key', () => {
      expect(Signature.DATA_KEY).toBe('bs.signature')
    })
  })

  describe('constructor', () => {
    it('should give the canvas the pixels of its box', () => {
      create()
      const ratio = Math.max(window.devicePixelRatio || 1, 1)

      expect(canvas().width).toBe(Math.round(300 * ratio))
      expect(canvas().height).toBe(Math.round(150 * ratio))
    })

    it('should start empty', () => {
      const signature = create()

      expect(signature.isEmpty()).toBe(true)
      expect(signature.toData()).toEqual([])
      expect(painted()).toBe(0)
    })

    it('should do nothing without a canvas', () => {
      fixtureEl.innerHTML = '<div class="signature"></div>'
      const signature = new Signature(el())

      expect(signature.isEmpty()).toBe(true)
      expect(signature.toDataURL()).toBe('')
      expect(() => signature.clear()).not.toThrow()
    })

    it('should mark a disabled pad', () => {
      create({ disabled: true })

      expect(el().classList.contains('disabled')).toBe(true)
    })
  })

  describe('drawing', () => {
    it('should record a stroke and paint it', () => {
      const signature = create()
      draw([
        [20, 20],
        [60, 50],
        [120, 40],
        [200, 90],
      ])

      const [stroke] = signature.toData()
      expect(signature.isEmpty()).toBe(false)
      expect(signature.toData()).toHaveLength(1)
      expect(stroke.points).toHaveLength(4)
      expect(stroke.points[0]).toMatchObject({ x: 20, y: 20, time: 0, pressure: 0 })
      expect(stroke.points[3]).toMatchObject({ x: 200, y: 90, time: 30 })
      expect(painted()).toBeGreaterThan(0)
    })

    it('should paint a single click as a dot', () => {
      const signature = create()
      draw([[50, 50]])

      expect(signature.toData()[0].points).toHaveLength(1)
      expect(painted()).toBeGreaterThan(0)
      expect(signature.toSVG()).toContain('<circle cx="50" cy="50"')
    })

    it('should drop points that are too close to the last one', () => {
      const signature = create()
      draw([
        [20, 20],
        [21, 20],
        [22, 21],
        [60, 60],
      ])

      expect(signature.toData()[0].points).toHaveLength(2)
    })

    it('should draw in the text color of the canvas by default', () => {
      const signature = create()
      draw([
        [20, 20],
        [100, 20],
      ])

      const ratio = Math.max(window.devicePixelRatio || 1, 1)
      const [red, green, blue] = canvas()
        .getContext('2d')!
        .getImageData(Math.round(60 * ratio), Math.round(20 * ratio), 1, 1).data

      expect(signature.toData()[0].color).toBeNull()
      expect([red, green, blue]).toEqual([10, 20, 30])
    })

    it('should use the color option and setColor() for new strokes', () => {
      const signature = create({ color: '#ff0000' })
      draw([
        [20, 20],
        [100, 20],
      ])
      signature.setColor('blue')
      draw([
        [20, 60],
        [100, 60],
      ])

      expect(signature.toData().map((stroke) => stroke.color)).toEqual(['#ff0000', 'blue'])
    })

    it('should read the color from the data attribute', () => {
      fixtureEl.innerHTML = MARKUP
      el().setAttribute('data-bs-color', 'green')
      const signature = new Signature(el())
      draw([
        [20, 20],
        [100, 20],
      ])

      expect(signature.toData()[0].color).toBe('green')
    })

    it('should ignore other mouse buttons', () => {
      const signature = create()
      draw(
        [
          [20, 20],
          [100, 20],
        ],
        { button: 2 },
      )

      expect(signature.isEmpty()).toBe(true)
    })

    it('should ignore a second pointer while one draws', () => {
      const signature = create()
      pointer('pointerdown', 20, 20)
      pointer('pointerdown', 200, 100, { pointerId: 2 })
      pointer('pointermove', 220, 120, { pointerId: 2 })
      pointer('pointermove', 80, 20)
      pointer('pointerup', 80, 20)

      expect(signature.toData()).toHaveLength(1)
      expect(signature.toData()[0].points.map(({ x }) => x)).toEqual([20, 80])
    })

    it('should end the stroke when the pointer is cancelled', () => {
      const signature = create()
      pointer('pointerdown', 20, 20)
      pointer('pointermove', 80, 20)
      pointer('pointercancel', 80, 20)
      pointer('pointermove', 200, 100)

      expect(signature.toData()[0].points).toHaveLength(2)
    })

    it('should make the line thinner where the hand is fast', () => {
      const signature = create()
      const points = (gap: number) => [0, 1, 2, 3, 4].map((index) => ({ x: index * 20, y: 10, time: index * gap, pressure: 0 }))
      const slow = signature._strokeWidths(points(200))
      const fast = signature._strokeWidths(points(2))

      expect(slow.at(-1)).toBeGreaterThan(fast.at(-1)!)
      expect(fast.at(-1)).toBe(0.5)
      expect(Math.max(...slow)).toBeLessThanOrEqual(2.5)
    })

    it('should take the width from the pressure of a pen', () => {
      const signature = create({ minWidth: 1, maxWidth: 5 })
      draw(
        [
          [20, 20],
          [100, 20],
        ],
        { pointerType: 'pen', pressure: 0.5 },
      )

      const [stroke] = signature.toData()
      expect(stroke.points[0].pressure).toBe(0.5)
      expect(signature._strokeWidths(stroke.points)).toEqual([3, 3])
    })

    it('should not draw when disabled, and draw again when enabled', () => {
      const signature = create({ disabled: true })
      draw([
        [20, 20],
        [100, 20],
      ])
      expect(signature.isEmpty()).toBe(true)

      signature.enable()
      draw([
        [20, 20],
        [100, 20],
      ])
      expect(signature.isEmpty()).toBe(false)
      expect(el().classList.contains('disabled')).toBe(false)

      signature.disable()
      draw([
        [20, 60],
        [100, 60],
      ])
      expect(signature.toData()).toHaveLength(1)
    })
  })

  describe('events', () => {
    it('should fire begin, end and change for a stroke', () => {
      create()
      const fired: string[] = []
      let empty: unknown

      el().addEventListener('begin.bs.signature', () => fired.push('begin'))
      el().addEventListener('end.bs.signature', () => fired.push('end'))
      el().addEventListener('change.bs.signature', (event) => {
        fired.push('change')
        empty = (event as Event & { empty: boolean }).empty
      })
      draw([
        [20, 20],
        [100, 20],
      ])

      expect(fired).toEqual(['begin', 'end', 'change'])
      expect(empty).toBe(false)
    })

    it('should not start a stroke when begin is prevented', () => {
      const signature = create()
      el().addEventListener('begin.bs.signature', (event) => event.preventDefault())
      draw([
        [20, 20],
        [100, 20],
      ])

      expect(signature.isEmpty()).toBe(true)
    })

    it('should fire change with empty set when the pad is cleared', () => {
      const signature = create()
      draw([
        [20, 20],
        [100, 20],
      ])
      const states: boolean[] = []
      el().addEventListener('change.bs.signature', (event) => states.push((event as Event & { empty: boolean }).empty))

      signature.clear()
      signature.clear()

      expect(states).toEqual([true])
    })
  })

  describe('clear and undo', () => {
    it('should remove everything on clear()', () => {
      const signature = create()
      draw([
        [20, 20],
        [100, 20],
      ])
      signature.clear()

      expect(signature.isEmpty()).toBe(true)
      expect(painted()).toBe(0)
    })

    it('should remove only the last stroke on undo()', () => {
      const signature = create()
      draw([
        [20, 20],
        [100, 20],
      ])
      draw([
        [20, 60],
        [100, 60],
      ])
      signature.undo()

      expect(signature.toData()).toHaveLength(1)
      expect(signature.toData()[0].points[0].y).toBe(20)

      signature.undo()
      signature.undo()
      expect(signature.isEmpty()).toBe(true)
    })

    it('should clear and undo from buttons inside the pad, with both attribute prefixes', () => {
      const signature = create()
      draw([
        [20, 20],
        [100, 20],
      ])
      draw([
        [20, 60],
        [100, 60],
      ])

      fixtureEl.querySelector<HTMLElement>('#undo')!.click()
      expect(signature.toData()).toHaveLength(1)

      fixtureEl.querySelector<HTMLElement>('#clear')!.click()
      expect(signature.isEmpty()).toBe(true)
    })

    it('should leave the drawing alone when a disabled pad gets a clear click', () => {
      const signature = create()
      draw([
        [20, 20],
        [100, 20],
      ])
      signature.disable()
      fixtureEl.querySelector<HTMLElement>('#clear')!.click()

      expect(signature.isEmpty()).toBe(false)
    })
  })

  describe('hidden field', () => {
    it('should hold the drawing after a stroke and nothing after clear()', () => {
      const signature = create()
      draw([
        [20, 20],
        [100, 20],
      ])
      expect(input().value.startsWith('data:image/png;base64,')).toBe(true)

      signature.clear()
      expect(input().value).toBe('')
    })

    it('should hold an SVG when the type option says so', () => {
      create({ type: 'image/svg+xml' })
      draw([
        [20, 20],
        [100, 20],
      ])

      expect(input().value.startsWith('data:image/svg+xml;charset=utf-8,%3Csvg')).toBe(true)
    })
  })

  describe('export', () => {
    it('should write an SVG in the size of the pad, with one group per stroke', () => {
      const signature = create({ color: '#f00' })
      draw([
        [20, 20],
        [60, 50],
        [120, 40],
      ])
      draw([
        [20, 100],
        [120, 100],
      ])

      const svg = new DOMParser().parseFromString(signature.toSVG(), 'image/svg+xml').documentElement

      expect(svg.getAttribute('viewBox')).toBe('0 0 300 150')
      expect(svg.querySelectorAll('g')).toHaveLength(2)
      expect(svg.querySelector('g')!.getAttribute('stroke')).toBe('#f00')
      expect(svg.querySelectorAll('g:first-child path')).toHaveLength(3)
      expect(svg.querySelector('path')!.getAttribute('d')).toBe('M20 20Q20 20 40 35')
    })

    it('should put the text color into the SVG for strokes with no color', () => {
      const signature = create()
      draw([
        [20, 20],
        [100, 20],
      ])

      expect(signature.toSVG()).toContain('stroke="rgb(10, 20, 30)"')
    })

    it('should escape a color in the SVG', () => {
      const signature = create({ color: '"><script>' })
      draw([
        [20, 20],
        [100, 20],
      ])

      expect(signature.toSVG()).not.toContain('<script>')
    })

    it('should return data URLs', () => {
      const signature = create()
      draw([
        [20, 20],
        [100, 20],
      ])

      expect(signature.toDataURL().startsWith('data:image/png;base64,')).toBe(true)
      expect(signature.toDataURL('image/svg+xml').startsWith('data:image/svg+xml;charset=utf-8,')).toBe(true)
    })

    it('should give back a copy of the strokes', () => {
      const signature = create()
      draw([
        [20, 20],
        [100, 20],
      ])
      signature.toData()[0].points[0].x = 999

      expect(signature.toData()[0].points[0].x).toBe(20)
    })
  })

  describe('import', () => {
    it('should draw strokes from fromData()', () => {
      const signature = create()
      draw([
        [20, 20],
        [60, 50],
        [120, 40],
      ])
      const data = signature.toData()
      const before = painted()

      signature.clear()
      signature.fromData(data)

      expect(signature.toData()).toEqual(data)
      expect(painted()).toBe(before)
    })

    it('should show a picture from fromDataURL() and drop it on clear()', async () => {
      const signature = create()
      const states: boolean[] = []
      el().addEventListener('change.bs.signature', (event) => states.push((event as Event & { empty: boolean }).empty))

      await signature.fromDataURL(PIXEL)
      expect(signature.isEmpty()).toBe(false)
      expect(signature.toData()).toEqual([])
      expect(signature.toSVG()).toContain('<image href="data:image/gif')
      expect(input().value).not.toBe('')

      signature.clear()
      expect(signature.isEmpty()).toBe(true)
      expect(states).toEqual([false, true])
    })

    it('should reject fromDataURL() for a picture that does not load', async () => {
      const signature = create()

      await expect(signature.fromDataURL('data:image/png;base64,AAAA')).rejects.toThrow()
      expect(signature.isEmpty()).toBe(true)
    })
  })

  describe('resize and theme', () => {
    it('should keep the drawing when the box changes size', async () => {
      const signature = create()
      draw([
        [20, 20],
        [100, 20],
      ])

      canvas().style.width = '200px'
      await new Promise((resolve) => setTimeout(resolve, 100))

      const ratio = Math.max(window.devicePixelRatio || 1, 1)
      expect(canvas().width).toBe(Math.round(200 * ratio))
      expect(painted()).toBeGreaterThan(0)
      expect(signature.toData()[0].points[0].x).toBe(20)
    })

    it('should get its size when a hidden pad shows', async () => {
      fixtureEl.innerHTML = `<div hidden>${MARKUP}</div>`
      new Signature(el())
      expect(canvas().width).toBe(300)

      fixtureEl.querySelector<HTMLElement>('[hidden]')!.hidden = false
      await new Promise((resolve) => setTimeout(resolve, 100))

      expect(canvas().width).toBe(Math.round(300 * Math.max(window.devicePixelRatio || 1, 1)))
    })

    it('should draw again in the new text color when the theme changes', async () => {
      create()
      draw([
        [20, 20],
        [100, 20],
      ])

      canvas().style.color = 'rgb(200, 100, 50)'
      document.documentElement.setAttribute('data-bs-theme', 'dark')
      await new Promise((resolve) => setTimeout(resolve, 50))

      const ratio = Math.max(window.devicePixelRatio || 1, 1)
      const [red, green, blue] = canvas()
        .getContext('2d')!
        .getImageData(Math.round(60 * ratio), Math.round(20 * ratio), 1, 1).data
      // The colors of a redrawn canvas are a step or two off after rounding
      expect(Math.abs(red - 200) + Math.abs(green - 100) + Math.abs(blue - 50)).toBeLessThan(8)
      expect(red).toBeGreaterThan(150)
    })
  })

  describe('dispose', () => {
    it('should stop drawing and drop the instance', () => {
      const signature = create()
      const element = el()
      signature.dispose()
      draw([
        [20, 20],
        [100, 20],
      ])
      fixtureEl.querySelector<HTMLElement>('#clear')!.click()

      expect(Signature.getInstance(element)).toBeNull()
      expect(painted()).toBe(0)
    })
  })

  describe('data API', () => {
    it('should create an instance for both attribute prefixes', () => {
      fixtureEl.innerHTML = `${MARKUP}<div id="alias" data-tblr-toggle="signature"><canvas></canvas></div>`

      expect(Signature.getOrCreateInstance(el())).toBeInstanceOf(Signature)
      expect(fixtureEl.querySelector('#alias')!.matches(':is([data-bs-toggle="signature"], [data-tblr-toggle="signature"])')).toBe(true)
    })
  })
})
