import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest'
import * as VanillaCalendarPro from 'vanilla-calendar-pro'
import Dropdown from '../../src/bootstrap/dropdown'
import Modal from '../../src/bootstrap/modal'
import Offcanvas from '../../src/bootstrap/offcanvas'
import Popover from '../../src/bootstrap/popover'
import Tooltip from '../../src/bootstrap/tooltip'
import Combobox from '../../src/combobox'
import Datepicker from '../../src/datepicker'
import { clearFixture, getFixture } from '../helpers/fixture'

// One overlay opened from inside another one, without mocks
describe('nested overlays', () => {
  let fixtureEl: HTMLElement
  let instances: { dispose(): void }[] = []

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  beforeEach(() => {
    window.VanillaCalendarPro = VanillaCalendarPro
  })

  afterEach(() => {
    for (const instance of instances.reverse()) {
      instance.dispose()
    }

    instances = []
    clearFixture()
    delete window.VanillaCalendarPro
  })

  const track = <T extends { dispose(): void }>(instance: T): T => {
    instances.push(instance)
    return instance
  }

  const find = (selector: string): HTMLElement => fixtureEl.querySelector<HTMLElement>(selector)!
  const pressEscape = (target: HTMLElement): boolean => target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))

  const containers = {
    modal: {
      html: (body: string, id = 'dialog') => `<div class="modal" id="${id}" tabindex="-1" style="display: none"><div class="modal-dialog"><div class="modal-content"><div class="modal-body">${body}</div></div></div></div>`,
      create: (element: HTMLElement) => track(new Modal(element)),
    },
    offcanvas: {
      html: (body: string, id = 'dialog') => `<div class="offcanvas offcanvas-end" id="${id}" tabindex="-1"><div class="offcanvas-body">${body}</div></div>`,
      create: (element: HTMLElement) => track(new Offcanvas(element)),
    },
  }

  const layers: Record<string, { html: string; create: (element: HTMLElement) => { show(): unknown; dispose(): void } }> = {
    tooltip: { html: '<button type="button" id="trigger" title="Tip">Trigger</button>', create: (element) => new Tooltip(element, { animation: false, trigger: 'manual' }) },
    popover: { html: '<button type="button" id="trigger" data-bs-content="Text">Trigger</button>', create: (element) => new Popover(element, { animation: false }) },
    datepicker: { html: '<input type="text" id="trigger">', create: (element) => new Datepicker(element) },
  }

  describe.each(Object.keys(containers) as (keyof typeof containers)[])('in a %s', (name) => {
    const { html, create } = containers[name]

    it.each(Object.keys(layers))('closes only the %s on the first Escape', async (layerName) => {
      fixtureEl.innerHTML = html(layers[layerName].html)
      const container = create(find('#dialog'))
      await container.show()
      const trigger = find('#trigger')
      const layer = track(layers[layerName].create(trigger))
      await layer.show()

      pressEscape(trigger)
      expect(container._isShown).toBe(true)
      expect(layerName === 'datepicker' ? (layer as Datepicker)._isShown : (layer as Tooltip)._isShown()).toBe(false)

      pressEscape(trigger)
      expect(container._isShown).toBe(false)
    })

    it('leaves the Escape event alone for other listeners', async () => {
      fixtureEl.innerHTML = html(layers.popover.html)
      const container = create(find('#dialog'))
      await container.show()
      const popover = track(layers.popover.create(find('#trigger')))
      await popover.show()
      let seen = 0
      const listener = (): void => {
        seen++
      }

      document.addEventListener('keydown', listener)
      const notPrevented = pressEscape(find('#trigger'))
      document.removeEventListener('keydown', listener)

      expect(notPrevented).toBe(true)
      expect(seen).toBe(1)
    })

    it('closes on Escape when the open tooltip belongs to the page behind', async () => {
      fixtureEl.innerHTML = layers.tooltip.html + html('<button type="button" id="inside">Inside</button>')
      const container = create(find('#dialog'))
      await container.show()
      await track(layers.tooltip.create(find('#trigger'))).show()

      pressEscape(find('#inside'))
      expect(container._isShown).toBe(false)
    })

    it('closes on Escape when hiding the tooltip is prevented', async () => {
      fixtureEl.innerHTML = html(layers.tooltip.html)
      const container = create(find('#dialog'))
      await container.show()
      const trigger = find('#trigger')
      await track(layers.tooltip.create(trigger)).show()
      const prevent = (event: Event): void => event.preventDefault()
      trigger.addEventListener('hide.bs.tooltip', prevent)

      pressEscape(trigger)
      trigger.removeEventListener('hide.bs.tooltip', prevent)
      expect(container._isShown).toBe(false)
    })

    it('hides an open popover when it hides', async () => {
      fixtureEl.innerHTML = html(layers.popover.html)
      const container = create(find('#dialog'))
      await container.show()
      const popover = track(layers.popover.create(find('#trigger')) as Popover)
      await popover.show()
      await container.hide()

      expect(popover._isShown()).toBe(false)
      expect(document.querySelector('.popover')).toBeNull()
    })
  })

  it('hides an open popover with a responsive offcanvas', async () => {
    fixtureEl.innerHTML = `<div class="offcanvas-lg offcanvas-end" id="dialog" tabindex="-1">${layers.popover.html}</div>`
    const popover = track(layers.popover.create(find('#trigger')) as Popover)
    await popover.show()
    find('#dialog').dispatchEvent(new Event('hide.bs.offcanvas'))

    expect(popover._isShown()).toBe(false)
  })

  it('removes the offcanvas listener of a disposed popover', () => {
    fixtureEl.innerHTML = containers.offcanvas.html(layers.popover.html)
    const popover = new Popover(find('#trigger'))
    const handler = popover._hideModalHandler
    let calls = 0
    popover._hideModalHandler = handler
    popover.hide = () => {
      calls++
    }
    find('#dialog').dispatchEvent(new Event('hide.bs.offcanvas'))
    popover.dispose()
    find('#dialog').dispatchEvent(new Event('hide.bs.offcanvas'))

    expect(calls).toBe(1)
  })

  it('keeps the focus in an offcanvas after a modal above it closes', async () => {
    fixtureEl.innerHTML = `<button type="button" id="behind">Behind</button>${containers.offcanvas.html('<input id="in-panel">', 'panel')}${containers.modal.html('<input id="in-modal">')}`
    const panel = containers.offcanvas.create(find('#panel'))
    const modal = containers.modal.create(find('#dialog'))
    await panel.show()
    await modal.show()

    find('#behind').focus()
    expect(document.activeElement).toBe(find('#in-modal'))

    await modal.hide()
    find('#behind').focus()
    expect(document.activeElement).toBe(find('#in-panel'))

    await panel.hide()
    find('#behind').focus()
    expect(document.activeElement).toBe(find('#behind'))
  })

  it('keeps the arrow keys of a combobox away from a dropdown beside it', () => {
    fixtureEl.innerHTML = [
      '<form>',
      '  <select id="select"><option value="a">A</option><option value="b">B</option></select>',
      '  <div class="dropdown"><button type="button" id="toggle" data-bs-toggle="dropdown">Actions</button><div class="dropdown-menu" id="menu"><a class="dropdown-item" href="#">Edit</a></div></div>',
      '</form>',
    ].join('')
    const combobox = track(new Combobox(find('#select'), { search: false }))
    const dropdown = track(new Dropdown(find('#toggle')))
    combobox.show()
    const items = [...fixtureEl.querySelectorAll<HTMLElement>('.combobox-menu .dropdown-item')]
    items[0].focus()
    items[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))

    expect(document.activeElement).toBe(items[1])
    expect(dropdown._isShown()).toBe(false)
  })
})
