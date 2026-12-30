import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import Alert from '../../src/bootstrap/alert'
import Collapse from '../../src/bootstrap/collapse'
import Menu from '../../src/bootstrap/menu'
import EventHandler from '../../src/bootstrap/dom/event-handler'
import Dialog from '../../src/bootstrap/dialog'
import Offcanvas from '../../src/bootstrap/offcanvas'
import Tab from '../../src/bootstrap/tab'
import Toast from '../../src/bootstrap/toast'
import Tooltip from '../../src/bootstrap/tooltip'
import { clearBodyAndDocument, clearFixture, getFixture } from '../helpers/fixture'

const settlesWithin = (promise: Promise<void> | void, ms = 200): Promise<boolean> => Promise.race([Promise.resolve(promise).then(() => true), new Promise<boolean>((resolve) => setTimeout(() => resolve(false), ms))])

describe('transition promises', () => {
  let fixtureEl: HTMLElement

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  afterEach(() => {
    clearFixture()
    clearBodyAndDocument()
    vi.restoreAllMocks()
    document.documentElement.classList.remove('dialog-open')
    for (const el of document.querySelectorAll('.tooltip, .popover')) {
      el.remove()
    }
  })

  it('Alert#close resolves after the alert is removed', async () => {
    fixtureEl.innerHTML = '<div class="alert fade show"></div>'
    const el = fixtureEl.querySelector<HTMLElement>('.alert')!

    await new Alert(el).close()

    expect(fixtureEl.querySelector('.alert')).toBeNull()
  })

  it('Alert#close resolves when close.bs.alert is prevented', async () => {
    fixtureEl.innerHTML = '<div class="alert fade show"></div>'
    const el = fixtureEl.querySelector<HTMLElement>('.alert')!
    EventHandler.on(el, 'close.bs.alert', (event: Event) => event.preventDefault())

    await new Alert(el).close()

    expect(fixtureEl.querySelector('.alert')).not.toBeNull()
  })

  it('Collapse show, hide and toggle resolve after the transition', async () => {
    fixtureEl.innerHTML = '<div class="collapse"></div>'
    const el = fixtureEl.querySelector<HTMLElement>('.collapse')!
    const collapse = new Collapse(el, { toggle: false })

    await collapse.show()
    expect(el.classList.contains('show')).toBe(true)

    await collapse.hide()
    expect(el.classList.contains('hiding')).toBe(false)

    await collapse.toggle()
    expect(el.classList.contains('show')).toBe(true)
  })

  it('Collapse#show resolves when the collapse is already shown', async () => {
    fixtureEl.innerHTML = '<div class="collapse show"></div>'
    const collapse = new Collapse(fixtureEl.querySelector<HTMLElement>('.collapse')!, { toggle: false })

    await expect(collapse.show()).resolves.toBeUndefined()
  })

  it('Menu show and hide resolve', async () => {
    fixtureEl.innerHTML = '<div><button data-bs-toggle="menu">Open</button><div class="menu"></div></div>'
    const dropdown = new Menu(fixtureEl.querySelector<HTMLElement>('button')!)

    await dropdown.show()
    expect(fixtureEl.querySelector('.menu')!.classList.contains('show')).toBe(true)

    await dropdown.hide()
    expect(fixtureEl.querySelector('.menu')!.classList.contains('hiding')).toBe(false)
  })

  it('Dialog show and hide resolve after shown and hidden', async () => {
    fixtureEl.innerHTML = '<dialog class="dialog"></dialog>'
    const el = fixtureEl.querySelector<HTMLElement>('.dialog')!
    const dialog = new Dialog(el)
    const events: string[] = []
    EventHandler.on(el, 'shown.bs.dialog', () => events.push('shown'))
    EventHandler.on(el, 'hidden.bs.dialog', () => events.push('hidden'))

    await dialog.show()
    expect(events).toEqual(['shown'])

    await dialog.hide()
    expect(events).toEqual(['shown', 'hidden'])
  })

  it('Dialog#toggle returns a promise', async () => {
    fixtureEl.innerHTML = '<dialog class="dialog"></dialog>'
    const dialog = new Dialog(fixtureEl.querySelector<HTMLElement>('.dialog')!)

    await dialog.toggle()
    await dialog.toggle()

    expect(fixtureEl.querySelector('.dialog')!.classList.contains('hiding')).toBe(false)
  })

  it.each(['show', 'hide'] as const)('Dialog#%s resolves when the dialog is disposed during the transition', async (method) => {
    fixtureEl.innerHTML = '<dialog class="dialog" style="transition: opacity 0.05s"></dialog>'
    const el = fixtureEl.querySelector<HTMLDialogElement>('.dialog')!
    const dialog = new Dialog(el)
    if (method === 'hide') {
      await dialog.show()
    }

    const promise = dialog[method]()
    dialog.dispose()

    expect(await settlesWithin(promise)).toBe(true)
    expect(el.open).toBe(false)
    expect(document.documentElement.classList.contains('dialog-open')).toBe(false)
  })

  it('Offcanvas show and hide resolve after shown and hidden', async () => {
    fixtureEl.innerHTML = '<dialog class="offcanvas"></dialog>'
    const el = fixtureEl.querySelector<HTMLElement>('.offcanvas')!
    const offcanvas = new Offcanvas(el)

    await offcanvas.show()
    expect(el.classList.contains('show')).toBe(true)

    await offcanvas.hide()
    expect(el.classList.contains('hiding')).toBe(false)
  })

  it('Tab#show resolves after both panes switched', async () => {
    fixtureEl.innerHTML = [
      '<ul class="nav" role="tablist">',
      '<li><button class="nav-link active" data-bs-target="#a" role="tab">A</button></li>',
      '<li><button class="nav-link" data-bs-target="#b" role="tab">B</button></li>',
      '</ul>',
      '<div class="tab-content"><div class="tab-pane fade show active" id="a"></div><div class="tab-pane fade" id="b"></div></div>',
    ].join('')
    const [, second] = Array.from(fixtureEl.querySelectorAll<HTMLElement>('.nav-link'))

    await new Tab(second).show()

    expect(second.classList.contains('active')).toBe(true)
    expect(fixtureEl.querySelector('#b')!.classList.contains('show')).toBe(true)
    expect(fixtureEl.querySelector('#a')!.classList.contains('hiding')).toBe(false)
  })

  it('Tab#show resolves after the new pane finishes fading in', async () => {
    fixtureEl.innerHTML = [
      '<style>.fade { transition: opacity 50ms linear } .fade:not(.show) { opacity: 0 }</style>',
      '<ul class="nav" role="tablist">',
      '<li><button class="nav-link active" data-bs-target="#a" role="tab">A</button></li>',
      '<li><button class="nav-link" data-bs-target="#b" role="tab">B</button></li>',
      '</ul>',
      '<div class="tab-content"><div class="tab-pane fade show active" id="a"></div><div class="tab-pane fade" id="b"></div></div>',
    ].join('')
    const [, second] = Array.from(fixtureEl.querySelectorAll<HTMLElement>('.nav-link'))
    const pane = fixtureEl.querySelector<HTMLElement>('#b')!
    let fadeInEnded = false
    pane.addEventListener('transitionend', () => {
      fadeInEnded ||= pane.classList.contains('show')
    })

    await new Tab(second).show()

    expect(fadeInEnded).toBe(true)
  })

  it('Toast show and hide resolve', async () => {
    fixtureEl.innerHTML = '<div class="toast"></div>'
    const el = fixtureEl.querySelector<HTMLElement>('.toast')!
    const toast = new Toast(el, { autohide: false })

    await toast.show()
    expect(el.classList.contains('show')).toBe(true)

    await toast.hide()
    expect(el.classList.contains('hiding')).toBe(false)
  })

  it.each([true, false])('Toast#show resolves when the toast is disposed in shown.bs.toast (animation: %s)', async (animation) => {
    fixtureEl.innerHTML = '<div class="toast"></div>'
    const el = fixtureEl.querySelector<HTMLElement>('.toast')!
    const toast = new Toast(el, { animation })
    EventHandler.on(el, 'shown.bs.toast', () => toast.dispose())

    expect(await settlesWithin(toast.show())).toBe(true)
    expect(Toast.getInstance(el)).toBeNull()
  })

  it('Tooltip show and hide resolve', async () => {
    fixtureEl.innerHTML = '<a href="#" title="tip">Tip</a>'
    const tooltip = new Tooltip(fixtureEl.querySelector<HTMLElement>('a')!)

    await tooltip.show()
    expect(tooltip.tip!.classList.contains('show')).toBe(true)

    await tooltip.hide()
    expect(document.querySelector('.tooltip.show')).toBeNull()
  })

  it('Tooltip#toggle resolves', async () => {
    fixtureEl.innerHTML = '<a href="#" title="tip">Tip</a>'
    const tooltip = new Tooltip(fixtureEl.querySelector<HTMLElement>('a')!)

    await tooltip.toggle()
    expect(tooltip.tip!.classList.contains('show')).toBe(true)
  })

  it('Tooltip#toggle resolves when the pointer enters the tip during the hide delay', async () => {
    fixtureEl.innerHTML = '<a href="#" title="tip">Tip</a>'
    const tooltip = new Tooltip(fixtureEl.querySelector<HTMLElement>('a')!, { delay: { show: 0, hide: 50 } })
    await tooltip.show()

    const toggled = tooltip.toggle()
    tooltip.tip!.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))

    expect(await settlesWithin(toggled)).toBe(true)
    expect(tooltip.tip!.classList.contains('show')).toBe(true)
  })

  it('Tooltip#toggle resolves when the trigger is hidden during the show delay', async () => {
    fixtureEl.innerHTML = '<a href="#" title="tip">Tip</a>'
    const el = fixtureEl.querySelector<HTMLElement>('a')!
    const tooltip = new Tooltip(el, { delay: { show: 20, hide: 0 } })
    const onError = vi.fn((event: ErrorEvent) => event.preventDefault())
    window.addEventListener('error', onError)

    const toggled = tooltip.toggle()
    el.style.display = 'none'

    expect(await settlesWithin(toggled)).toBe(true)
    // WebKit reports the error after the promise callbacks, the others before
    await vi.waitFor(() => {
      expect(onError).toHaveBeenCalledOnce()
    })
    window.removeEventListener('error', onError)
  })
})
