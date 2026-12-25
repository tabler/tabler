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

  const zIndexOf = (element: Element): number => Number.parseInt(getComputedStyle(element).zIndex, 10)

  // The stylesheet is not loaded here, so the layers get their numbers inline in a <style>
  const withLayers = (body: string): string => `<style>.modal,.offcanvas{position:fixed}.offcanvas-backdrop{position:fixed;z-index:1040}.offcanvas{z-index:1045}.modal-backdrop{position:fixed;z-index:1050}.modal{z-index:1055}</style>${body}`

  describe('stacking order', () => {
    it('puts an offcanvas opened over a modal on top of it, with its backdrop', async () => {
      fixtureEl.innerHTML = withLayers(containers.modal.html('Modal') + containers.offcanvas.html('Panel', 'panel'))
      const modal = containers.modal.create(find('#dialog'))
      const panel = containers.offcanvas.create(find('#panel'))
      await modal.show()
      await panel.show()

      const backdrop = document.querySelector('.offcanvas-backdrop')!
      expect(zIndexOf(backdrop)).toBeGreaterThan(zIndexOf(modal._element))
      expect(zIndexOf(panel._element)).toBeGreaterThan(zIndexOf(backdrop))

      await panel.hide()
      expect(panel._element.style.zIndex).toBe('')
    })

    it('puts a modal on top of an offcanvas that was lifted over another modal', async () => {
      fixtureEl.innerHTML = withLayers(containers.modal.html('First') + containers.offcanvas.html('Panel', 'panel') + containers.modal.html('Second', 'second'))
      const first = containers.modal.create(find('#dialog'))
      const panel = containers.offcanvas.create(find('#panel'))
      const second = containers.modal.create(find('#second'))
      await first.show()
      await panel.show()
      await first.hide()
      await second.show()

      expect(zIndexOf(second._element)).toBeGreaterThan(zIndexOf(panel._element))

      second.dispose()
      instances = instances.filter((instance) => instance !== second)
      expect(find('#second').style.zIndex).toBe('')
    })

    it('leaves the order of the stylesheet when it is already right', async () => {
      fixtureEl.innerHTML = withLayers(containers.offcanvas.html('Panel', 'panel') + containers.modal.html('Modal'))
      await containers.offcanvas.create(find('#panel')).show()
      const modal = containers.modal.create(find('#dialog'))
      await modal.show()

      expect(find('#panel').style.zIndex).toBe('')
      expect(modal._element.style.zIndex).toBe('')
    })
  })

  describe.each(Object.keys(containers) as (keyof typeof containers)[])('popups of a %s', (name) => {
    const { html, create } = containers[name]

    it('keeps the focus in a field of a popover on <body>', async () => {
      fixtureEl.innerHTML = html(`<input id="first">${layers.popover.html}`)
      const container = create(find('#dialog'))
      await container.show()
      const popover = track(new Popover(find('#trigger'), { animation: false, html: true, sanitize: false, content: '<input id="in-popover">' }))
      await popover.show()

      const field = document.querySelector<HTMLElement>('#in-popover')!
      expect(find('#dialog').contains(field)).toBe(false)
      field.focus()
      expect(document.activeElement).toBe(field)
    })

    it('closes a dropdown and a combobox when it is hidden from code', async () => {
      fixtureEl.innerHTML = html(
        '<div class="dropdown"><button type="button" id="toggle" data-bs-toggle="dropdown">Menu</button><div class="dropdown-menu"><a class="dropdown-item" href="#">Item</a></div></div>' + '<select id="inline"><option value="a">A</option></select><select id="body"><option value="a">A</option></select>',
      )
      const container = create(find('#dialog'))
      await container.show()
      const dropdown = track(new Dropdown(find('#toggle')))
      const inline = track(new Combobox(find('#inline')))
      const onBody = track(new Combobox(find('#body'), { container: 'body' }))
      void dropdown.show()
      inline.show()
      onBody.show()
      expect([dropdown._isShown(), inline._isShown(), onBody._isShown()]).toEqual([true, true, true])

      await container.hide()
      expect([dropdown._isShown(), inline._isShown(), onBody._isShown()]).toEqual([false, false, false])
    })

    it('closes a datepicker when it is hidden from code', async () => {
      fixtureEl.innerHTML = html('<input id="date">')
      const container = create(find('#dialog'))
      await container.show()
      const datepicker = track(new Datepicker(find('#date')))
      await datepicker.show()
      expect(datepicker._isShown).toBe(true)

      await container.hide()
      expect(datepicker._isShown).toBe(false)
    })

    it('keeps its popups open when hiding is prevented', async () => {
      fixtureEl.innerHTML = html('<select id="body"><option value="a">A</option></select>')
      const container = create(find('#dialog'))
      await container.show()
      const combobox = track(new Combobox(find('#body'), { container: 'body' }))
      combobox.show()
      const prevent = (event: Event): void => event.preventDefault()
      find('#dialog').addEventListener(`hide.bs.${name}`, prevent)
      await container.hide()
      find('#dialog').removeEventListener(`hide.bs.${name}`, prevent)

      expect(combobox._isShown()).toBe(true)
    })

    it('leaves the popups of the page behind open', async () => {
      fixtureEl.innerHTML = `<select id="behind"><option value="a">A</option></select>${html('Text')}`
      const container = create(find('#dialog'))
      await container.show()
      const combobox = track(new Combobox(find('#behind'), { container: 'body' }))
      combobox.show()
      await container.hide()

      expect(combobox._isShown()).toBe(true)
    })
  })

  describe.each(['true', 'outside'])('a field in a dropdown with auto-close "%s"', (autoClose) => {
    const openDropdown = (field: string): Dropdown => {
      fixtureEl.innerHTML = `<div class="dropdown"><button type="button" id="toggle" data-bs-toggle="dropdown" data-bs-auto-close="${autoClose}">Filters</button><div class="dropdown-menu">${field}</div></div>`
      const dropdown = track(new Dropdown(find('#toggle')))
      void dropdown.show()
      return dropdown
    }

    it('keeps the dropdown open when a day is picked', async () => {
      const dropdown = openDropdown('<input id="date">')
      const datepicker = track(new Datepicker(find('#date')))
      await datepicker.show()
      document.querySelector<HTMLElement>('.vc [data-vc-date-btn]')!.click()

      expect(datepicker.getSelectedDates()).toHaveLength(1)
      expect(dropdown._isShown()).toBe(true)

      document.body.click()
      expect(dropdown._isShown()).toBe(false)
    })

    it('keeps the dropdown open when an item of a combobox on <body> is picked', () => {
      const dropdown = openDropdown('<select id="select"><option value="a">A</option><option value="b">B</option></select>')
      const combobox = track(new Combobox(find('#select'), { container: 'body' }))
      combobox.show()
      document.querySelector<HTMLElement>('.combobox-menu [data-bs-value="b"]')!.click()

      expect((find('#select') as HTMLSelectElement).value).toBe('b')
      expect(dropdown._isShown()).toBe(true)
    })
  })

  describe('a dialog in the markup of another dialog', () => {
    const pairs = (['modal', 'offcanvas'] as const).flatMap((outer) => (['modal', 'offcanvas'] as const).map((inner) => [inner, outer] as const))

    it.each(pairs)('closes only the inner %s of a %s on the first Escape', async (inner, outer) => {
      fixtureEl.innerHTML = containers[outer].html(containers[inner].html('<input id="field">', 'inner'), 'outer')
      const outerDialog = containers[outer].create(find('#outer'))
      const innerDialog = containers[inner].create(find('#inner'))
      await outerDialog.show()
      await innerDialog.show()

      pressEscape(find('#field'))
      expect([innerDialog._isShown, outerDialog._isShown]).toEqual([false, true])

      pressEscape(find('#outer'))
      expect(outerDialog._isShown).toBe(false)
    })

    it('keeps both open when the inner one ignores the keyboard', async () => {
      fixtureEl.innerHTML = containers.offcanvas.html(containers.modal.html('<input id="field">', 'inner'), 'outer')
      const outer = containers.offcanvas.create(find('#outer'))
      const inner = track(new Modal(find('#inner'), { keyboard: false }))
      await outer.show()
      await inner.show()

      pressEscape(find('#field'))
      expect([inner._isShown, outer._isShown]).toEqual([true, true])
    })
  })
})
