import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest'
import * as VanillaCalendarPro from 'vanilla-calendar-pro'
import Menu from '../../src/bootstrap/menu'
import Dialog from '../../src/bootstrap/dialog'
import Drawer from '../../src/bootstrap/drawer'
import Popover from '../../src/bootstrap/popover'
import Tooltip from '../../src/bootstrap/tooltip'
import Colorpicker from '../../src/colorpicker'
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
    dialog: {
      html: (body: string, id = 'dialog') => `<dialog class="dialog" id="${id}"><div class="dialog-body">${body}</div></dialog>`,
      create: (element: HTMLElement) => track(new Dialog(element)),
    },
    drawer: {
      html: (body: string, id = 'dialog') => `<dialog class="drawer drawer-end" id="${id}"><div class="drawer-body">${body}</div></dialog>`,
      create: (element: HTMLElement) => track(new Drawer(element)),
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

    it('lets other listeners see the Escape, and keeps it from closing the dialog', async () => {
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

      expect(notPrevented).toBe(false)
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

  it('hides an open popover with a responsive drawer', async () => {
    fixtureEl.innerHTML = `<dialog class="lg:drawer drawer-end" id="dialog" open>${layers.popover.html}</dialog>`
    const popover = track(layers.popover.create(find('#trigger')) as Popover)
    await popover.show()
    find('#dialog').dispatchEvent(new Event('hide.bs.drawer', { bubbles: true }))

    expect(popover._isShown()).toBe(false)
  })

  it('removes the overlay listener of a disposed popover', async () => {
    fixtureEl.innerHTML = containers.drawer.html(layers.popover.html)
    const popover = new Popover(find('#trigger'), { animation: false })
    await popover.show()
    let calls = 0
    popover.hide = () => {
      calls++
    }
    find('#dialog').dispatchEvent(new Event('hide.bs.drawer', { bubbles: true }))
    popover.dispose()
    find('#dialog').dispatchEvent(new Event('hide.bs.drawer', { bubbles: true }))

    expect(calls).toBe(1)
  })

  it('keeps the focus in a drawer after a dialog above it closes', async () => {
    fixtureEl.innerHTML = `<button type="button" id="behind">Behind</button>${containers.drawer.html('<input id="in-panel">', 'panel')}${containers.dialog.html('<input id="in-dialog">')}`
    const panel = containers.drawer.create(find('#panel'))
    const dialog = containers.dialog.create(find('#dialog'))
    await panel.show()
    await dialog.show()

    find('#behind').focus()
    expect(document.activeElement).toBe(find('#in-dialog'))

    await dialog.hide()
    find('#behind').focus()
    expect(document.activeElement).toBe(find('#in-panel'))

    await panel.hide()
    find('#behind').focus()
    expect(document.activeElement).toBe(find('#behind'))
  })

  it('keeps the arrow keys of a combobox away from a dropdown beside it', () => {
    fixtureEl.innerHTML = ['<form>', '  <select id="select"><option value="a">A</option><option value="b">B</option></select>', '  <div><button type="button" id="toggle" data-bs-toggle="menu">Actions</button><div class="menu" id="menu"><a class="menu-item" href="#">Edit</a></div></div>', '</form>'].join('')
    const combobox = track(new Combobox(find('#select'), { search: false }))
    const dropdown = track(new Menu(find('#toggle')))
    combobox.show()
    const items = [...fixtureEl.querySelectorAll<HTMLElement>('.combobox-menu .menu-item')]
    items[0].focus()
    items[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))

    expect(document.activeElement).toBe(items[1])
    expect(dropdown._isShown()).toBe(false)
  })

  it('puts a drawer opened over a dialog on top of it', async () => {
    fixtureEl.innerHTML = containers.dialog.html('<input id="in-dialog">') + containers.drawer.html('<input id="in-panel">', 'panel')
    await containers.dialog.create(find('#dialog')).show()
    const panel = containers.drawer.create(find('#panel'))
    await panel.show()

    find('#in-dialog').focus()
    expect(document.activeElement).toBe(find('#in-panel'))

    await panel.hide()
    find('#in-dialog').focus()
    expect(document.activeElement).toBe(find('#in-dialog'))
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
      field.focus()
      expect(document.activeElement).toBe(field)
    })

    it('closes a dropdown and a combobox when it is hidden from code', async () => {
      fixtureEl.innerHTML = html('<div><button type="button" id="toggle" data-bs-toggle="menu">Menu</button><div class="menu"><a class="menu-item" href="#">Item</a></div></div>' + '<select id="inline"><option value="a">A</option></select><select id="body"><option value="a">A</option></select>')
      const container = create(find('#dialog'))
      await container.show()
      const dropdown = track(new Menu(find('#toggle')))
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

  describe('every popup in every overlay', () => {
    type Control = { show(): unknown; hide(): unknown }

    const drawer = 'position: fixed; inset: 0 auto 0 0; width: 20rem; --tblr-sidebar-drawer: 1'
    const native = (element: HTMLElement): Control => ({
      show: () => (element as HTMLDialogElement).showModal(),
      hide: () =>
        new Promise((resolve) => {
          element.addEventListener('close', resolve, { once: true })
          ;(element as HTMLDialogElement).close()
        }),
    })

    const overlays: Record<string, { open: string; create: (element: HTMLElement) => Control }> = {
      'dialog': { open: '<dialog class="dialog" id="overlay">', create: (element) => track(new Dialog(element)) },
      'drawer': { open: '<dialog class="drawer drawer-end" id="overlay">', create: (element) => track(new Drawer(element)) },
      'responsive drawer': { open: '<dialog class="lg:drawer drawer-end" id="overlay">', create: (element) => track(new Drawer(element)) },
      'sidebar drawer': { open: `<dialog class="sidebar" id="overlay" style="${drawer}">`, create: (element) => track(new Drawer(element)) },
      'plain <dialog>': { open: '<dialog id="overlay">', create: native },
    }

    type Popup = { html: string; create: (element: HTMLElement) => { show(): unknown; dispose(): void; _isShown: unknown }; element: () => HTMLElement | null }

    const popups: Record<string, Popup> = {
      tooltip: { html: layers.tooltip.html, create: (element) => new Tooltip(element, { animation: false, trigger: 'manual' }), element: () => document.querySelector('.tooltip') },
      popover: { html: layers.popover.html, create: (element) => new Popover(element, { animation: false }), element: () => document.querySelector('.popover') },
      menu: { html: '<div><button type="button" id="trigger" data-bs-toggle="menu">Menu</button><div class="menu"><a class="menu-item" href="#">Item</a></div></div>', create: (element) => new Menu(element), element: () => document.querySelector('.menu.show') },
      datepicker: { html: layers.datepicker.html, create: (element) => new Datepicker(element), element: () => document.querySelector('.vc') },
      colorpicker: { html: '<input type="text" id="trigger" value="#ff0000">', create: (element) => new Colorpicker(element), element: () => document.querySelector('.colorpicker-panel.show') },
      combobox: { html: '<select id="trigger"><option value="a">A</option></select>', create: (element) => new Combobox(element), element: () => document.querySelector('.combobox-menu.show') },
    }

    const isShown = (popup: { _isShown: unknown }): unknown => (typeof popup._isShown === 'function' ? (popup._isShown as () => boolean).call(popup) : popup._isShown)
    const pairs = Object.keys(overlays).flatMap((overlay) => Object.keys(popups).map((popup) => [popup, overlay] as const))

    it.each(pairs)('shows a %s in a %s, and closes it with the overlay', async (popupName, overlayName) => {
      fixtureEl.innerHTML = `${overlays[overlayName].open}${popups[popupName].html}</dialog>`
      const element = find('#overlay')
      // Created while the overlay is still closed, as the page start does
      const popup = track(popups[popupName].create(find('#trigger')))
      const overlay = overlays[overlayName].create(element)
      await overlay.show()
      await popup.show()

      expect(isShown(popup)).toBe(true)
      expect(element.contains(popups[popupName].element())).toBe(true)

      await overlay.hide()
      expect(isShown(popup)).toBe(false)
    })

    const parts = {
      'sidebar': '<dialog class="sidebar" id="overlay" style="display: block">',
      'responsive drawer': '<dialog class="lg:drawer drawer-end" id="overlay" style="display: block">',
    }

    const onBody = ['tooltip', 'popover', 'datepicker', 'colorpicker']

    it.each(Object.keys(parts).flatMap((part) => onBody.map((popup) => [popup, part] as const)))('puts a %s on <body> for a %s that is part of the page', async (popupName, partName) => {
      fixtureEl.innerHTML = `${parts[partName as keyof typeof parts]}${popups[popupName].html}</dialog>`
      const popup = track(popups[popupName].create(find('#trigger')))
      await popup.show()

      expect(popups[popupName].element()!.parentElement).toBe(document.body)
    })

    it.each(onBody)('moves a %s with a sidebar that changes from a drawer to a part of the page', async (popupName) => {
      fixtureEl.innerHTML = `${overlays['sidebar drawer'].open}${popups[popupName].html}</dialog>`
      const element = find('#overlay')
      const popup = track(popups[popupName].create(find('#trigger')))
      const overlay = overlays['sidebar drawer'].create(element)
      await overlay.show()
      await popup.show()
      expect(popups[popupName].element()!.parentElement).toBe(element)

      await overlay.hide()
      element.style.display = 'block'
      await popup.show()
      expect(popups[popupName].element()!.parentElement).toBe(document.body)
    })

    it('keeps a container set by the user', async () => {
      fixtureEl.innerHTML = `<div id="box"></div>${overlays.dialog.open}${layers.tooltip.html}${'<input type="text" id="color">'}</dialog>`
      await overlays.dialog.create(find('#overlay')).show()
      const tooltip = track(new Tooltip(find('#trigger'), { animation: false, trigger: 'manual', container: '#box' }))
      const colorpicker = track(new Colorpicker(find('#color'), { container: '#box' }))
      await tooltip.show()
      expect(tooltip.tip!.parentElement).toBe(find('#box'))

      await colorpicker.show()
      expect(popups.colorpicker.element()!.parentElement).toBe(find('#box'))
    })

    it('keeps the focus in a combobox menu moved out of a non-modal overlay', () => {
      fixtureEl.innerHTML = `<dialog id="overlay" open>${popups.combobox.html}</dialog>`
      const combobox = track(new Combobox(find('#trigger'), { container: 'body', search: false }))
      combobox.show()
      const item = document.querySelector<HTMLElement>('body > .combobox-menu .menu-item')!
      item.focus()

      expect(document.activeElement).toBe(item)
      expect(combobox._isShown()).toBe(true)
    })

    it('leaves the calendar of a field in a shadow root there', async () => {
      const root = fixtureEl.appendChild(document.createElement('div')).attachShadow({ mode: 'open' })
      root.innerHTML = '<input type="text">'
      const datepicker = track(new Datepicker(root.querySelector('input')!))
      await datepicker.show()

      expect(datepicker.calendar!.context.mainElement.getRootNode()).toBe(root)
    })

    it('closes a tooltip with an overlay in the same shadow root', async () => {
      const root = fixtureEl.appendChild(document.createElement('div')).attachShadow({ mode: 'open' })
      root.innerHTML = `${overlays.dialog.open}${layers.tooltip.html}</dialog>`
      const dialog = track(new Dialog(root.querySelector<HTMLElement>('#overlay')!))
      await dialog.show()
      const tooltip = track(new Tooltip(root.querySelector<HTMLElement>('#trigger')!, { animation: false, trigger: 'manual' }))
      await tooltip.show()
      expect(tooltip._isShown()).toBe(true)

      await dialog.hide()
      expect(tooltip._isShown()).toBe(false)
    })

    it('closes a menu that `container` moved out of the overlay', async () => {
      fixtureEl.innerHTML = `<div id="box"></div>${overlays.dialog.open}${popups.menu.html}</dialog>`
      const overlay = overlays.dialog.create(find('#overlay'))
      await overlay.show()
      const menu = track(new Menu(find('#trigger'), { container: find('#box') }))
      await menu.show()
      expect(find('#box').contains(popups.menu.element())).toBe(true)

      await overlay.hide()
      expect(menu._isShown()).toBe(false)
      expect(find('#overlay').contains(menu._menu)).toBe(true)
    })

    it('ignores a `close` event that is not from a dialog', async () => {
      fixtureEl.innerHTML = `<div id="box">${layers.tooltip.html}</div>`
      const tooltip = track(new Tooltip(find('#trigger'), { animation: false, trigger: 'manual' }))
      await tooltip.show()
      find('#box').dispatchEvent(new Event('close', { bubbles: true }))
      document.dispatchEvent(new Event('close'))

      expect(tooltip._isShown()).toBe(true)
    })

    it('leaves a popup open when its overlay is open again by the time `close` fires', async () => {
      fixtureEl.innerHTML = `${overlays['plain <dialog>'].open}${layers.tooltip.html}</dialog>`
      const element = find('#overlay') as HTMLDialogElement
      const closed = new Promise((resolve) => element.addEventListener('close', resolve, { once: true }))
      element.showModal()
      const tooltip = track(new Tooltip(find('#trigger'), { animation: false, trigger: 'manual' }))
      await tooltip.show()
      element.close()
      element.showModal()
      await closed

      expect(tooltip._isShown()).toBe(true)
    })
  })

  describe.each(['true', 'outside'])('a field in a dropdown with auto-close "%s"', (autoClose) => {
    const openDropdown = (field: string): Menu => {
      fixtureEl.innerHTML = `<div><button type="button" id="toggle" data-bs-toggle="menu" data-bs-auto-close="${autoClose}">Filters</button><div class="menu">${field}</div></div>`
      const dropdown = track(new Menu(find('#toggle')))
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
    const pairs = (['dialog', 'drawer'] as const).flatMap((outer) => (['dialog', 'drawer'] as const).map((inner) => [inner, outer] as const))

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
      fixtureEl.innerHTML = containers.drawer.html(containers.dialog.html('<input id="field">', 'inner'), 'outer')
      const outer = containers.drawer.create(find('#outer'))
      const inner = track(new Dialog(find('#inner'), { keyboard: false }))
      await outer.show()
      await inner.show()

      pressEscape(find('#field'))
      expect([inner._isShown, outer._isShown]).toEqual([true, true])
    })
  })
})
