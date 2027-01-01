import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest'
import { clearFixture, getFixture } from '../helpers/fixture'
import Lightbox from '../../src/lightbox'
import { dispose } from '../../src/init'

// A 1x1 GIF, so the pictures load without a request
const PIXEL = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='
// A picture of its own for every call, so none of them is in the memory cache and each one has to load
let serial = 0
const src = (name: string): string => `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'%3E%3C!--${serial++}--%3E%3C/svg%3E#${name}`

const link = (id: string, attributes = ''): string => `<a id="${id}" href="${src(id)}" data-bs-toggle="lightbox" ${attributes}>${id}</a>`

describe('Lightbox', () => {
  let fixtureEl: HTMLElement

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  beforeEach(() => {
    fixtureEl.innerHTML = [link('one', 'data-bs-gallery="trip" data-bs-caption="First"'), link('two', 'data-bs-gallery="trip"'), link('three', 'data-bs-gallery="trip"'), link('alone')].join('')
  })

  afterEach(() => {
    dispose(fixtureEl)
    clearFixture()
    document.documentElement.removeAttribute('dir')
  })

  const el = (id: string): HTMLAnchorElement => fixtureEl.querySelector<HTMLAnchorElement>(`#${id}`)!
  const dialog = (): HTMLDialogElement | null => document.querySelector<HTMLDialogElement>('dialog.lightbox')
  const media = (): HTMLElement | null => dialog()!.querySelector<HTMLElement>('.lightbox-media')
  const shown = (): string => media()!.getAttribute('src')!.split('#')[1]
  const loaded = async (): Promise<void> => {
    await (media() as HTMLImageElement).decode()
    await new Promise((resolve) => setTimeout(resolve, 0))
  }
  const counter = (): string => dialog()!.querySelector('.lightbox-counter')!.textContent!
  const button = (name: string): HTMLButtonElement => dialog()!.querySelector<HTMLButtonElement>(`.lightbox-${name}`)!
  const key = (name: string): void => {
    dialog()!.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }))
  }
  const events = (element: HTMLElement, names: string[]): string[] => {
    const log: string[] = []
    for (const name of names) {
      element.addEventListener(`${name}.bs.lightbox`, () => log.push(name))
    }

    return log
  }

  describe('getters', () => {
    it('should return plugin name and defaults', () => {
      expect(Lightbox.NAME).toBe('lightbox')
      expect(Lightbox.Default.loop).toBe(true)
      expect(Object.keys(Lightbox.DefaultType)).toEqual(Object.keys(Lightbox.Default))
    })
  })

  describe('data-api', () => {
    it('should open the viewer on click and not follow the link', () => {
      const event = new MouseEvent('click', { bubbles: true, cancelable: true })
      el('one').dispatchEvent(event)

      expect(event.defaultPrevented).toBe(true)
      expect(dialog()!.open).toBe(true)
      expect(shown()).toBe('one')
    })

    it('should work with the data-tblr-* spelling', () => {
      fixtureEl.innerHTML = `<a id="a" href="${src('a')}" data-tblr-toggle="lightbox" data-tblr-gallery="g">a</a><a id="b" href="${src('b')}" data-tblr-toggle="lightbox" data-tblr-gallery="g">b</a>`
      el('b').click()

      expect(Lightbox.getInstance(el('b'))).toBeInstanceOf(Lightbox)
      expect(shown()).toBe('b')
      expect(counter()).toBe('2 / 2')
    })

    it('should leave a click with a modifier key to the browser', () => {
      const event = new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true })
      el('one').addEventListener('click', (e) => e.preventDefault(), { once: true })
      el('one').dispatchEvent(event)

      expect(dialog()).toBeNull()
    })
  })

  describe('show', () => {
    it('should build a labelled modal dialog with dark controls', () => {
      new Lightbox(el('one'), { label: 'Photos', labelClose: 'Zamknij' }).show()

      expect(dialog()!.matches(':modal')).toBe(true)
      expect(dialog()!.getAttribute('aria-label')).toBe('Photos')
      expect(dialog()!.getAttribute('data-bs-theme')).toBe('dark')
      expect(button('close').getAttribute('aria-label')).toBe('Zamknij')
      expect(button('previous').getAttribute('aria-label')).toBe('Previous')
    })

    it('should show the caption and use it as the alternative text', () => {
      new Lightbox(el('one')).show()
      const caption = dialog()!.querySelector<HTMLElement>('.lightbox-caption')!

      expect(caption.hidden).toBe(false)
      expect(caption.textContent).toBe('First')
      expect((media() as HTMLImageElement).alt).toBe('First')
    })

    it('should hide the caption, the counter and the arrows for a single picture', () => {
      new Lightbox(el('alone')).show()

      expect(dialog()!.querySelector<HTMLElement>('.lightbox-caption')!.hidden).toBe(true)
      expect(counter()).toBe('')
      expect(button('previous').hidden).toBe(true)
      expect(button('next').hidden).toBe(true)
    })

    it('should take the alternative text from aria-label or the thumbnail', () => {
      fixtureEl.innerHTML = `<a id="a" href="${src('a')}" aria-label="Sofa">a</a><a id="b" href="${src('b')}"><img src="${PIXEL}" alt="Desk"></a>`
      new Lightbox(el('a')).show()
      expect((media() as HTMLImageElement).alt).toBe('Sofa')

      new Lightbox(el('b')).show()
      expect((media() as HTMLImageElement).alt).toBe('Desk')
    })

    it('should prefer data-bs-src over href', () => {
      fixtureEl.innerHTML = `<a id="a" href="/photos/12" data-bs-toggle="lightbox" data-bs-src="${src('full')}">a</a>`
      el('a').click()

      expect(shown()).toBe('full')
    })

    it('should fire show and shown, and stay closed when show is prevented', () => {
      const log = events(el('one'), ['show', 'shown'])
      el('two').addEventListener('show.bs.lightbox', (event) => event.preventDefault())

      new Lightbox(el('two')).show()
      expect(dialog()).toBeNull()

      new Lightbox(el('one')).show()
      expect(log).toEqual(['show', 'shown'])
    })

    it('should lock the page scroll while open', () => {
      const instance = new Lightbox(el('one'))
      instance.show()
      expect(document.body.style.overflow).toBe('hidden')

      instance.hide()
      expect(document.body.style.overflow).toBe('')
    })

    it('should mark the stage as loading until the picture is there', async () => {
      new Lightbox(el('one')).show()
      const stage = dialog()!.querySelector('.lightbox-stage')!

      expect(stage.classList.contains('lightbox-loading')).toBe(true)
      await (media() as HTMLImageElement).decode()
      await new Promise((resolve) => setTimeout(resolve, 0))
      expect(stage.classList.contains('lightbox-loading')).toBe(false)
    })
  })

  describe('media types', () => {
    const open = (attributes: string): HTMLElement => {
      fixtureEl.innerHTML = `<a id="a" data-bs-toggle="lightbox" ${attributes}>a</a>`
      el('a').click()
      return media()!
    }

    it('should play a video file in a <video>', () => {
      const video = open('href="data:video/mp4;base64,AAAA#clip.mp4"') as HTMLVideoElement

      expect(video.tagName).toBe('VIDEO')
      expect(video.controls).toBe(true)
    })

    it('should embed a YouTube link', () => {
      for (const url of ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://youtu.be/dQw4w9WgXcQ', 'https://www.youtube.com/watch?list=x&v=dQw4w9WgXcQ']) {
        fixtureEl.innerHTML = `<a id="a" href="${url}">a</a>`
        const instance = new Lightbox(el('a'))

        expect(instance._slide()).toMatchObject({ type: 'iframe', src: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1' })
        instance.dispose()
      }
    })

    it('should embed a Vimeo link', () => {
      fixtureEl.innerHTML = '<a id="a" href="https://vimeo.com/22439234">a</a>'

      expect(new Lightbox(el('a'))._slide()).toMatchObject({ type: 'iframe', src: 'https://player.vimeo.com/video/22439234?autoplay=1' })
    })

    it('should follow data-bs-type when the address says nothing', () => {
      const frame = open(`href="${location.origin}/embed" data-bs-type="iframe" aria-label="Map"`) as HTMLIFrameElement

      expect(frame.tagName).toBe('IFRAME')
      expect(frame.title).toBe('Map')
    })

    it('should not put an address that is not http(s) into an iframe', () => {
      for (const url of ['javascript:alert(1)', 'data:text/html,<p>x</p>', 'about:blank']) {
        expect(open(`href="${url}" data-bs-type="iframe"`).tagName).toBe('IMG')
        Lightbox.getInstance(el('a'))!.hide()
      }
    })

    it('should remove a video when the viewer closes', () => {
      open('href="data:video/mp4;base64,AAAA#clip.mp4"')
      Lightbox.getInstance(el('a'))!.hide()

      expect(dialog()!.querySelector('video')).toBeNull()
    })
  })

  describe('gallery', () => {
    it('should open links whose caption or gallery is a number or empty', () => {
      fixtureEl.innerHTML = [link('one', 'data-bs-gallery="2024" data-bs-caption="2024"'), link('two', 'data-bs-gallery="2024" data-bs-caption=""')].join('')

      Lightbox.getOrCreateInstance(el('one')).show()

      expect(counter()).toContain('2')
      expect(dialog()!.querySelector('.lightbox-caption')!.textContent).toBe('2024')
    })

    it('should skip a link with a broken config and open the rest', () => {
      fixtureEl.insertAdjacentHTML('beforeend', link('broken', 'data-bs-gallery="trip" data-bs-loop="5"'))
      const error = vi.spyOn(console, 'error').mockImplementation(() => {})

      Lightbox.getOrCreateInstance(el('one')).show()

      expect(shown()).toBe('one')
      expect(error).toHaveBeenCalledTimes(1)
      error.mockRestore()
    })

    it('should collect the links of one gallery in document order', () => {
      new Lightbox(el('two')).show()

      expect(shown()).toBe('two')
      expect(counter()).toBe('2 / 3')
      expect(button('next').hidden).toBe(false)
    })

    it('should step with next(), prev() and the buttons, and wrap around', () => {
      const instance = new Lightbox(el('three'))
      instance.show()

      instance.next()
      expect(shown()).toBe('one')

      instance.prev()
      expect(shown()).toBe('three')

      button('previous').click()
      expect(shown()).toBe('two')

      button('next').click()
      expect(counter()).toBe('3 / 3')
    })

    it('should stop at the ends without loop', () => {
      const instance = new Lightbox(el('one'), { loop: false })
      instance.show()

      expect(button('previous').disabled).toBe(true)
      instance.prev()
      expect(shown()).toBe('one')

      instance.to(2)
      expect(button('next').disabled).toBe(true)
      instance.next()
      expect(shown()).toBe('three')
    })

    it('should step with the arrow keys, Home and End', () => {
      new Lightbox(el('one')).show()

      key('ArrowRight')
      expect(shown()).toBe('two')

      key('ArrowLeft')
      expect(shown()).toBe('one')

      key('End')
      expect(shown()).toBe('three')

      key('Home')
      expect(shown()).toBe('one')
    })

    it('should swap the arrow keys in RTL', () => {
      document.documentElement.dir = 'rtl'
      new Lightbox(el('one')).show()

      key('ArrowLeft')
      expect(shown()).toBe('two')
    })

    it('should keep the old picture until the new one has loaded, then slide', async () => {
      // Without a loop only the second picture is loaded ahead, so the third one has to load
      const instance = new Lightbox(el('one'), { loop: false })
      instance.show()
      const stage = dialog()!.querySelector('.lightbox-stage')!
      const first = media()!
      await loaded()
      expect(first.classList.contains('lightbox-media-enter')).toBe(false)

      instance.to(2)
      expect(shown()).toBe('three')
      expect(first.isConnected).toBe(true)
      expect(first.classList.contains('lightbox-media-leave')).toBe(false)

      await loaded()
      expect(media()!.classList.contains('lightbox-media-enter')).toBe(true)
      expect(stage.classList.contains('lightbox-stage-backward')).toBe(false)
      // No stylesheet here, so there is no animation to wait for
      expect(stage.querySelectorAll('.lightbox-media')).toHaveLength(1)

      instance.prev()
      expect(stage.classList.contains('lightbox-stage-backward')).toBe(true)
    })

    it('should slide at once to a picture that was loaded ahead', async () => {
      const instance = new Lightbox(el('one'))
      instance.show()
      const first = media()!
      await loaded()
      await new Promise((resolve) => setTimeout(resolve, 50))

      instance.next()
      expect(first.classList.contains('lightbox-media-leave')).toBe(true)
      expect(media()!.classList.contains('lightbox-media-enter')).toBe(true)
    })

    it('should drop a picture that did not load before the next step', async () => {
      const instance = new Lightbox(el('one'), { loop: false })
      instance.show()
      await loaded()

      instance.to(2)
      instance.to(1)
      await loaded()

      expect(shown()).toBe('two')
      expect(dialog()!.querySelectorAll('.lightbox-media')).toHaveLength(1)
    })

    it('should turn the slide around in RTL', () => {
      document.documentElement.dir = 'rtl'
      const instance = new Lightbox(el('one'))
      instance.show()
      instance.next()

      expect(dialog()!.querySelector('.lightbox-stage')!.classList.contains('lightbox-stage-backward')).toBe(true)
    })

    it('should fire slid with the indexes and the link of the new slide', () => {
      const instance = new Lightbox(el('one'))
      let detail: Record<string, unknown> = {}
      el('one').addEventListener('slid.bs.lightbox', (event) => {
        const { from, to, relatedTarget } = event as unknown as Record<string, unknown>
        detail = { from, to, relatedTarget }
      })

      instance.show()
      instance.next()

      expect(detail).toEqual({ from: 0, to: 1, relatedTarget: el('two') })
    })

    it('should see a link added after the first open', () => {
      const instance = new Lightbox(el('one'))
      instance.show()
      instance.hide()

      fixtureEl.insertAdjacentHTML('beforeend', link('four', 'data-bs-gallery="trip"'))
      instance.show()

      expect(counter()).toBe('1 / 4')
    })
  })

  describe('hide', () => {
    it('should close on the close button, on Escape and on a click beside the picture', () => {
      const instance = new Lightbox(el('one'))

      instance.show()
      button('close').click()
      expect(dialog()!.open).toBe(false)

      instance.show()
      dialog()!.dispatchEvent(new Event('cancel', { cancelable: true }))
      expect(dialog()!.open).toBe(false)

      instance.show()
      dialog()!.querySelector<HTMLElement>('.lightbox-stage')!.click()
      expect(dialog()!.open).toBe(false)
    })

    it('should stay open on a click on the picture', () => {
      new Lightbox(el('one')).show()
      media()!.click()

      expect(dialog()!.open).toBe(true)
    })

    it('should fire hide and hidden, and stay open when hide is prevented', () => {
      const instance = new Lightbox(el('one'))
      const log = events(el('one'), ['hide', 'hidden'])
      const prevent = (event: Event): void => event.preventDefault()

      instance.show()
      el('one').addEventListener('hide.bs.lightbox', prevent)
      instance.hide()
      expect(dialog()!.open).toBe(true)
      expect(log).toEqual(['hide'])

      el('one').removeEventListener('hide.bs.lightbox', prevent)
      instance.hide()
      expect(dialog()!.open).toBe(false)
      expect(log).toEqual(['hide', 'hide', 'hidden'])
    })

    it('should give the focus back to the link', () => {
      el('one').focus()
      const instance = new Lightbox(el('one'))
      instance.show()
      expect(dialog()!.contains(document.activeElement)).toBe(true)

      instance.hide()
      expect(document.activeElement).toBe(el('one'))
    })

    it('should hand the viewer over when another lightbox opens', () => {
      const first = new Lightbox(el('one'))
      const log = events(el('one'), ['hidden'])
      first.show()
      new Lightbox(el('alone')).show()

      expect(log).toEqual(['hidden'])
      expect(shown()).toBe('alone')
      expect(document.querySelectorAll('dialog.lightbox')).toHaveLength(1)
      expect(dialog()!.open).toBe(true)
    })
  })

  describe('dispose', () => {
    it('should close the viewer and remove it from the page', () => {
      const instance = new Lightbox(el('one'))
      instance.show()
      instance.dispose()

      expect(dialog()).toBeNull()
      expect(document.body.style.overflow).toBe('')
      expect(Lightbox.getInstance(el('one'))).toBeNull()
    })
  })
})
