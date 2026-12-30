import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest'
import { page } from 'vitest/browser'
import Offcanvas from '../../src/bootstrap/offcanvas'
import Dropdown from '../../src/bootstrap/dropdown'
import { clearBodyAndDocument, clearFixture, getFixture } from '../helpers/fixture'

import '../../src/offcanvas'

// The rules of the stylesheet that the behaviour depends on: the panel is an
// overlay below the breakpoint and part of the navbar from it up
// (`scss/tests/navbar-drawer.test.mjs` checks the real ones).
const STYLE = `<style>
  .offcanvas { position: fixed; inset: 0 auto 0 0; width: 300px; margin: 0; }
  .offcanvas:not([open]) { display: none; }
  .dropdown-menu { display: none; }
  .dropdown-menu.show { display: block; }
  @media (min-width: 768px) {
    .md\\:navbar-expand .navbar-toggler { display: none; }
    .md\\:navbar-expand dialog.offcanvas { position: static; display: contents; transition: none; }
    .md\\:navbar-expand .offcanvas-header { display: none; }
  }
</style>`

const navbar = (prefix = 'bs'): string =>
  [
    STYLE,
    '<nav class="navbar md:navbar-expand">',
    `  <button class="navbar-toggler" type="button" data-${prefix}-toggle="offcanvas" data-${prefix}-target="#navbar-menu" aria-controls="navbar-menu" aria-expanded="false" aria-label="Toggle navigation">`,
    '    <span class="navbar-toggler-icon"></span>',
    '  </button>',
    '  <dialog class="offcanvas offcanvas-start" id="navbar-menu" aria-labelledby="navbar-menu-label">',
    '    <div class="offcanvas-header">',
    '      <h2 class="offcanvas-title" id="navbar-menu-label">Menu</h2>',
    `      <button type="button" class="btn-close" data-${prefix}-dismiss="offcanvas" aria-label="Close"></button>`,
    '    </div>',
    '    <div class="offcanvas-body">',
    '      <ul class="navbar-nav">',
    '        <li class="nav-item"><a class="nav-link" href="#">Home</a></li>',
    '        <li class="nav-item dropdown">',
    `          <a class="nav-link dropdown-toggle" href="#" data-${prefix}-toggle="dropdown" role="button" aria-expanded="false">More</a>`,
    '          <div class="dropdown-menu"><a class="dropdown-item" href="#">Action</a></div>',
    '        </li>',
    '      </ul>',
    '    </div>',
    '  </dialog>',
    '</nav>',
  ].join('')

const once = (element: Element, type: string): Promise<Event> => new Promise((resolve) => element.addEventListener(type, resolve, { once: true }))

describe('drawer navbar', () => {
  let fixtureEl: HTMLElement

  const toggler = (): HTMLButtonElement => fixtureEl.querySelector('.navbar-toggler')!
  const panel = (): HTMLDialogElement => fixtureEl.querySelector('dialog')!

  const open = async (): Promise<void> => {
    const shown = once(panel(), 'shown.bs.offcanvas')
    toggler().click()
    await shown
  }

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  beforeEach(async () => {
    await page.viewport(500, 700)
  })

  afterEach(async () => {
    const instance = Offcanvas.getInstance(panel())
    instance?.dispose()
    clearFixture()
    clearBodyAndDocument()
    await page.viewport(1024, 768)
  })

  describe('below the breakpoint', () => {
    it('should keep the closed menu out of the page', () => {
      fixtureEl.innerHTML = navbar()

      expect(getComputedStyle(panel()).display).toBe('none')
      expect(toggler().getAttribute('aria-expanded')).toBe('false')
    })

    it('should open the menu as a modal panel and say so on the toggler', async () => {
      fixtureEl.innerHTML = navbar()

      await open()

      expect(panel().open).toBe(true)
      expect(panel().matches(':modal')).toBe(true)
      expect(toggler().getAttribute('aria-expanded')).toBe('true')
      expect(document.body.style.overflow).toBe('hidden')
      expect(panel().contains(document.activeElement)).toBe(true)
    })

    it('should close with the close button and return the focus to the toggler', async () => {
      fixtureEl.innerHTML = navbar()
      toggler().focus()
      await open()

      const hidden = once(panel(), 'hidden.bs.offcanvas')
      fixtureEl.querySelector<HTMLElement>('.btn-close')!.click()
      expect(toggler().getAttribute('aria-expanded')).toBe('false')
      await hidden

      expect(panel().open).toBe(false)
      expect(document.body.style.overflow).toBe('')
      expect(document.activeElement).toBe(toggler())
    })

    it('should close with Escape', async () => {
      fixtureEl.innerHTML = navbar()
      await open()

      const hidden = once(panel(), 'hidden.bs.offcanvas')
      panel().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
      await hidden

      expect(panel().open).toBe(false)
      expect(toggler().getAttribute('aria-expanded')).toBe('false')
    })

    it('should leave the toggler alone when the panel does not open', () => {
      fixtureEl.innerHTML = navbar()
      panel().addEventListener('show.bs.offcanvas', (event) => event.preventDefault())

      toggler().click()

      expect(panel().open).toBe(false)
      expect(toggler().getAttribute('aria-expanded')).toBe('false')
    })

    it('should reset the toggler when the browser closes the panel', async () => {
      fixtureEl.innerHTML = navbar()
      await open()

      const hidden = once(panel(), 'hidden.bs.offcanvas')
      panel().close()
      await hidden

      expect(toggler().getAttribute('aria-expanded')).toBe('false')
    })

    it('should not touch a trigger without `aria-expanded`, or one of another panel', async () => {
      fixtureEl.innerHTML = `${navbar()}<button id="plain" data-bs-toggle="offcanvas" data-bs-target="#navbar-menu"></button><button id="other" data-bs-toggle="offcanvas" data-bs-target="#other-panel" aria-expanded="false"></button>`

      await open()

      expect(fixtureEl.querySelector('#plain')!.hasAttribute('aria-expanded')).toBe(false)
      expect(fixtureEl.querySelector('#other')!.getAttribute('aria-expanded')).toBe('false')
    })

    it('should work with the `data-tblr-*` attributes', async () => {
      fixtureEl.innerHTML = navbar('tblr')

      await open()

      expect(panel().open).toBe(true)
      expect(toggler().getAttribute('aria-expanded')).toBe('true')
    })

    it('should open a dropdown inside the panel in the flow of the menu', async () => {
      fixtureEl.innerHTML = navbar()
      await open()
      const dropdownToggle = fixtureEl.querySelector<HTMLElement>('.dropdown-toggle')!
      const menu = fixtureEl.querySelector<HTMLElement>('.dropdown-menu')!

      const shown = once(dropdownToggle, 'shown.bs.dropdown')
      void new Dropdown(dropdownToggle).show()
      await shown

      expect(menu.classList.contains('show')).toBe(true)
      // No positioning engine in a navbar: the menu stays where the stylesheet puts it
      expect(menu.getAttribute('data-bs-popper')).toBe('static')
      expect(menu.style.position).toBe('')
      expect(panel().open).toBe(true)
    })
  })

  describe('across the breakpoint', () => {
    it('should show the menu in the navbar from the breakpoint up', async () => {
      fixtureEl.innerHTML = navbar()

      await page.viewport(1024, 768)

      expect(getComputedStyle(panel()).display).toBe('contents')
      expect(getComputedStyle(toggler()).display).toBe('none')
      expect(fixtureEl.querySelector<HTMLElement>('.nav-link')!.getClientRects().length).toBeGreaterThan(0)
    })

    it('should close an open panel when the navbar expands, and leave nothing behind', async () => {
      fixtureEl.innerHTML = navbar()
      await open()
      expect(document.body.style.overflow).toBe('hidden')

      const hidden = once(panel(), 'hidden.bs.offcanvas')
      await page.viewport(1024, 768)
      await hidden

      expect(panel().open).toBe(false)
      expect(panel().matches(':modal')).toBe(false)
      expect(panel().classList.contains('show')).toBe(false)
      expect(panel().classList.contains('hiding')).toBe(false)
      expect(document.body.style.overflow).toBe('')
      expect(toggler().getAttribute('aria-expanded')).toBe('false')
      expect(getComputedStyle(panel()).display).toBe('contents')
    })

    it('should open again after the navbar collapses back', async () => {
      fixtureEl.innerHTML = navbar()
      await open()
      const hidden = once(panel(), 'hidden.bs.offcanvas')
      await page.viewport(1024, 768)
      await hidden

      await page.viewport(500, 700)
      expect(getComputedStyle(panel()).display).toBe('none')
      await open()

      expect(panel().open).toBe(true)
      expect(toggler().getAttribute('aria-expanded')).toBe('true')
    })
  })
})
