import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest'
import { cdp, page, server } from 'vitest/browser'
import Drawer from '../../src/bootstrap/drawer'
import { clearBodyAndDocument, clearFixture, getFixture } from '../helpers/fixture'
import css from '../helpers/drawer.scss?inline'

// Synthetic pointer events never scroll, so they cannot show the browser taking a
// touch over. These specs load the real rules and send real touch input, which only
// Chromium offers. The other browsers check the `touch-action` it depends on.
const hasRealTouch = server.browser === 'chromium'

type TouchSession = { send: (method: string, params: unknown) => Promise<unknown> }

const PANELS: [string, string, string][] = [
  ['.drawer-start', 'drawer drawer-start', 'drawer'],
  ['.drawer-end', 'drawer drawer-end', 'drawer'],
  ['a responsive .drawer-start', 'lg:drawer drawer-start', 'drawer'],
  ['a responsive .drawer-end', 'lg:drawer drawer-end', 'drawer'],
  ['.sidebar', 'sidebar', 'sidebar'],
  ['.sidebar-end', 'sidebar sidebar-end', 'sidebar'],
]

const TALL = '<div style="height: 3000px">Text</div>'
const WIDE = '<div style="width: 2000px; height: 200px">Text</div>'
const WIDE_SCROLLER = `<div class="scroller" style="overflow-x: auto">${WIDE}</div>`

describe.each(['ltr', 'rtl'])('swipe over the body of a side panel in %s', (dir) => {
  let fixtureEl: HTMLElement
  let styleEl: HTMLStyleElement

  beforeAll(async () => {
    await page.viewport(375, 700)
    fixtureEl = getFixture()
    styleEl = document.createElement('style')
    // No transition: a panel is in place, and closed, at once
    styleEl.textContent = `${css} :root { --dir: ${dir === 'rtl' ? -1 : 1}; } dialog { transition: none !important; }`
    document.head.append(styleEl)
    document.documentElement.dir = dir
    Object.defineProperty(document.documentElement, 'ontouchstart', { value: () => {}, configurable: true })
  })

  afterAll(() => {
    styleEl.remove()
    document.documentElement.dir = ''
    delete (document.documentElement as unknown as Record<string, unknown>).ontouchstart
  })

  afterEach(() => {
    clearFixture()
    clearBodyAndDocument()
  })

  const open = async (classes: string, prefix: string, content: string) => {
    fixtureEl.innerHTML = [`<dialog class="${classes}">`, `  <div class="${prefix}-header" style="min-height: 50px">Title</div>`, `  <div class="${prefix}-body"><div style="width: 100%">${content}</div></div>`, '</dialog>'].join('')
    const panel = fixtureEl.querySelector('dialog')!
    await new Drawer(panel).show()
    // Two frames: the scroll timeline of the body reads the layout of the first one
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))

    return { panel, body: panel.querySelector<HTMLElement>(`.${prefix}-body`)! }
  }

  // Moves one finger from the middle of the panel, over the start of the body
  const swipe = async (panel: HTMLElement, body: HTMLElement, moveX: number, moveY: number) => {
    // The input takes the coordinates of the top page, the specs run in a frame
    const frame = window.frameElement!.getBoundingClientRect()
    const scale = frame.width / window.innerWidth
    const box = panel.getBoundingClientRect()
    const x = box.x + box.width / 2 - moveX / 2
    const y = body.getBoundingClientRect().y + (moveY ? 300 : 100)
    const session = cdp() as unknown as TouchSession
    const send = (type: string, step?: number) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: step === undefined ? [] : [{ x: frame.x + (x + moveX * step) * scale, y: frame.y + (y + moveY * step) * scale }],
      })

    await send('touchStart', 0)
    for (let step = 1; step <= 8; step++) {
      await send('touchMove', step / 8)
    }
    await send('touchEnd')
  }

  // Towards the edge of the panel: -1 is left, 1 is right
  const outwards = (classes: string) => (classes.includes('-end') !== (dir === 'rtl') ? 1 : -1)
  const towardsMore = dir === 'rtl' ? 1 : -1

  describe.each(PANELS)('%s', (_name, classes, prefix) => {
    it('should give up horizontal panning only when the body does not need it', async () => {
      const { panel, body } = await open(classes, prefix, TALL)
      expect(getComputedStyle(panel).touchAction).toBe('pan-y')
      expect(getComputedStyle(body).touchAction).toBe('pan-y')

      const wide = await open(classes, prefix, WIDE)
      expect(getComputedStyle(wide.body).touchAction).toBe('auto')
    })

    it.runIf(hasRealTouch)('should close on a swipe towards its edge', async () => {
      const { panel, body } = await open(classes, prefix, TALL)
      await swipe(panel, body, outwards(classes) * 160, 0)
      await expect.poll(() => panel.open).toBe(false)
    })

    it.runIf(hasRealTouch)('should stay open and scroll the body on a vertical move', async () => {
      const { panel, body } = await open(classes, prefix, TALL)
      await swipe(panel, body, 0, -200)
      await expect.poll(() => body.scrollTop).toBeGreaterThan(50)
      expect(panel.open).toBe(true)
    })

    it.runIf(hasRealTouch)('should stay open and scroll wide content', async () => {
      const inner = await open(classes, prefix, WIDE_SCROLLER)
      const scroller = inner.panel.querySelector('.scroller')!
      await swipe(inner.panel, inner.body, towardsMore * 160, 0)
      await expect.poll(() => Math.abs(scroller.scrollLeft)).toBeGreaterThan(50)
      expect(inner.panel.open).toBe(true)

      const { panel, body } = await open(classes, prefix, WIDE)
      await swipe(panel, body, towardsMore * 160, 0)
      await expect.poll(() => Math.abs(body.scrollLeft)).toBeGreaterThan(50)
      expect(panel.open).toBe(true)
    })
  })
})
