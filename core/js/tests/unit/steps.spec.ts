import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import css from '../../../scss/tabler.scss?inline'
import { clearFixture, getFixture } from '../helpers/fixture'

const contrast = (foreground: string, backgrounds: string[]): number => {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1
  const context = canvas.getContext('2d')!
  const luminance = (colors: string[]): number => {
    context.clearRect(0, 0, 1, 1)
    for (const color of colors) {
      context.fillStyle = color
      context.fillRect(0, 0, 1, 1)
    }

    const channels = [...context.getImageData(0, 0, 1, 1).data].slice(0, 3).map((value) => {
      const channel = value / 255
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
    })
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
  }

  const background = luminance(backgrounds)
  const text = luminance([...backgrounds, foreground])
  return (Math.max(text, background) + 0.05) / (Math.min(text, background) + 0.05)
}

describe('Steps contrast', () => {
  let style: HTMLStyleElement

  beforeAll(() => {
    style = document.createElement('style')
    style.textContent = css
    document.head.append(style)
  })

  afterEach(clearFixture)
  afterAll(() => style.remove())

  for (const theme of ['light', 'dark']) {
    for (const layout of ['', 'steps-vertical']) {
      it(`keeps upcoming labels and counters readable in ${theme} ${layout || 'horizontal'} steps`, () => {
        const fixture = getFixture()
        fixture.innerHTML = `<section data-bs-theme="${theme}" class="bg-surface">
          <ol class="steps steps-counter ${layout}">
            <li class="step-item active">Confirm details</li>
            <li class="step-item">Review order</li>
          </ol>
        </section>`
        const surface = fixture.querySelector('section')!
        const step = fixture.querySelector('.step-item:not(.active)')!
        const background = getComputedStyle(surface).backgroundColor
        const counter = getComputedStyle(step, '::before')

        expect(contrast(getComputedStyle(step).color, [background])).toBeGreaterThanOrEqual(4.5)
        expect(contrast(counter.color, [background, counter.backgroundColor])).toBeGreaterThanOrEqual(4.5)
      })
    }
  }
})
