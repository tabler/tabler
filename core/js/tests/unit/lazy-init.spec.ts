import { describe, it, expect, beforeAll, afterEach } from 'vitest'
import { clearFixture, getFixture } from '../helpers/fixture'
import { Tooltip } from '../../src/bootstrap'
import { registerPlugin } from '../../src/bootstrap/util/component-functions'

const bubble = (el: Element, type: string): void => {
  el.dispatchEvent(new Event(type, { bubbles: true }))
}

registerPlugin(Tooltip, {
  selector: '[data-lazy]',
  when: 'interaction',
  events: ['mouseover', 'focusin'],
  config: () => ({ placement: 'left' }),
})

describe("registerPlugin with when: 'interaction'", () => {
  let fixtureEl: HTMLElement

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  afterEach(() => {
    clearFixture()
  })

  it('creates the plugin with its config on the first event, also from a child', () => {
    fixtureEl.innerHTML = '<button data-lazy title="Hi"><span>x</span></button>'
    const el = fixtureEl.querySelector('button')!

    expect(Tooltip.getInstance(el)).toBeNull()

    bubble(el.querySelector('span')!, 'focusin')

    const tooltip = Tooltip.getInstance(el) as Tooltip & { _config: { placement: string } }
    expect(tooltip._config.placement).toBe('left')
  })

  it('ignores an event that is not listed', () => {
    fixtureEl.innerHTML = '<button data-lazy title="Hi">x</button>'
    const el = fixtureEl.querySelector('button')!

    bubble(el, 'click')

    expect(Tooltip.getInstance(el)).toBeNull()
  })

  it('keeps an existing instance untouched', () => {
    fixtureEl.innerHTML = '<button data-lazy title="Hi">x</button>'
    const el = fixtureEl.querySelector('button')!
    const tooltip = new Tooltip(el, { placement: 'top' })

    bubble(el, 'mouseover')

    expect(Tooltip.getInstance(el)).toBe(tooltip)
  })
})
