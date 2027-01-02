/**
 * --------------------------------------------------------------------------
 * Tabler lightbox.ts
 * Licensed under MIT (https://github.com/tabler/tabler/blob/dev/LICENSE)
 * --------------------------------------------------------------------------
 */

import BaseComponent from './bootstrap/base-component'
import EventHandler from './bootstrap/dom/event-handler'
import Manipulator from './bootstrap/dom/manipulator'
import SelectorEngine from './bootstrap/dom/selector-engine'
import { registerPlugin } from './bootstrap/util/component-functions'
import { isRTL } from './bootstrap/util/index'
import ScrollBarHelper from './bootstrap/util/scrollbar'
import Swipe from './bootstrap/util/swipe'
import type { ElementSelector } from './bootstrap/types'

type ComponentConfig = {
  gallery: string
  src: string
  type: string
  caption: string
  loop: boolean
  label: string
  labelClose: string
  labelPrevious: string
  labelNext: string
}

type ComponentConfigInput = Partial<ComponentConfig> & Record<string, unknown>

type SlideType = 'image' | 'video' | 'iframe'

type Slide = {
  type: SlideType
  src: string
  caption: string
  alt: string
}

/**
 * Constants
 */

const NAME = 'lightbox'
const DATA_KEY = `bs.${NAME}`
const EVENT_KEY = `.${DATA_KEY}`

const EVENT_SHOW = `show${EVENT_KEY}`
const EVENT_SHOWN = `shown${EVENT_KEY}`
const EVENT_SLID = `slid${EVENT_KEY}`
const EVENT_HIDE = `hide${EVENT_KEY}`
const EVENT_HIDDEN = `hidden${EVENT_KEY}`
const EVENT_CLICK_DATA_API = `click${EVENT_KEY}.data-api`

const CLASS_NAME_LIGHTBOX = 'lightbox'
const CLASS_NAME_LOADING = 'lightbox-loading'
const CLASS_NAME_MEDIA = 'lightbox-media'
const CLASS_NAME_ENTER = 'lightbox-media-enter'
const CLASS_NAME_LEAVE = 'lightbox-media-leave'
const CLASS_NAME_BACKWARD = 'lightbox-stage-backward'

const SELECTOR_DATA_TOGGLE = Manipulator.dataSelector('toggle', NAME)

const PATTERN_VIDEO = /\.(mp4|webm|ogv|ogg|mov|m4v)([?#]|$)/i
const PATTERN_YOUTUBE = /(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/
const PATTERN_VIMEO = /vimeo\.com\/(?:video\/)?(\d+)/

const ICON_PREVIOUS = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon" aria-hidden="true"><path d="M15 6l-6 6l6 6"/></svg>'
const ICON_NEXT = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon" aria-hidden="true"><path d="M9 6l6 6l-6 6"/></svg>'

// An embed runs what its address says, so only web addresses go into an <iframe>
const isWebUrl = (src: string): boolean => {
  try {
    return /^https?:$/.test(new URL(src, document.baseURI).protocol)
  } catch {
    return false
  }
}

const Default: ComponentConfig = {
  gallery: '',
  src: '',
  type: '',
  caption: '',
  loop: true,
  label: 'Lightbox',
  labelClose: 'Close',
  labelPrevious: 'Previous',
  labelNext: 'Next',
}

const DefaultType: Record<keyof ComponentConfig, string> = {
  gallery: 'string',
  src: 'string',
  type: 'string',
  caption: 'string',
  loop: 'boolean',
  label: 'string',
  labelClose: 'string',
  labelPrevious: 'string',
  labelNext: 'string',
}

/**
 * The one viewer of the page: a native `<dialog>`, made on the first open and
 * shared by every lightbox. `showModal()` gives it the top layer, the focus
 * trap, the inert page behind it and the Escape key.
 */
type Viewer = {
  dialog: HTMLDialogElement
  stage: HTMLElement
  caption: HTMLElement
  counter: HTMLElement
  close: HTMLButtonElement
  previous: HTMLButtonElement
  next: HTMLButtonElement
  swipe: Swipe
  scrollbar: ScrollBarHelper
}

type OpenState = {
  owner: Lightbox
  items: Lightbox[]
  index: number
}

let viewer: Viewer | null = null
let open: OpenState | null = null

const createElement = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, parent?: HTMLElement): HTMLElementTagNameMap[K] => {
  const element = document.createElement(tag)
  element.className = className
  parent?.append(element)
  return element
}

const createButton = (className: string, parent: HTMLElement, icon = ''): HTMLButtonElement => {
  const button = createElement('button', className, parent)
  button.type = 'button'
  button.innerHTML = icon
  return button
}

const step = (offset: number): void => {
  if (open) {
    open.owner.to(open.index + offset)
  }
}

const createViewer = (): Viewer => {
  const dialog = createElement('dialog', CLASS_NAME_LIGHTBOX)
  // The backdrop is dark in both color modes, so the controls are always the light ones.
  dialog.setAttribute('data-bs-theme', 'dark')

  const toolbar = createElement('div', 'lightbox-toolbar', dialog)
  const counter = createElement('div', 'lightbox-counter', toolbar)
  counter.setAttribute('aria-live', 'polite')
  const close = createButton('btn-close lightbox-close', toolbar)

  const previous = createButton('lightbox-nav lightbox-previous', dialog, ICON_PREVIOUS)
  const stage = createElement('figure', 'lightbox-stage', dialog)
  const caption = createElement('figcaption', 'lightbox-caption', stage)
  const next = createButton('lightbox-nav lightbox-next', dialog, ICON_NEXT)

  EventHandler.on(close, 'click', () => open?.owner.hide())
  EventHandler.on(previous, 'click', () => step(-1))
  EventHandler.on(next, 'click', () => step(1))

  // A click next to the picture closes the viewer, like a click on the backdrop of a dialog.
  EventHandler.on(dialog, 'click', (event: Event) => {
    if (event.target === dialog || event.target === stage) {
      open?.owner.hide()
    }
  })

  // Escape: go through hide(), so the `hide` event can cancel it.
  EventHandler.on(dialog, 'cancel', (event: Event) => {
    event.preventDefault()
    open?.owner.hide()
  })

  EventHandler.on(dialog, 'keydown', (event: KeyboardEvent) => {
    const forward = isRTL() ? 'ArrowLeft' : 'ArrowRight'
    const backward = isRTL() ? 'ArrowRight' : 'ArrowLeft'

    if (!open || event.altKey || event.ctrlKey || event.metaKey) {
      return
    }

    if (event.key === forward || event.key === backward) {
      event.preventDefault()
      step(event.key === forward ? 1 : -1)
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      open.owner.to(event.key === 'Home' ? 0 : open.items.length - 1)
    }
  })

  const swipe = new Swipe(dialog, {
    leftCallback: () => step(isRTL() ? -1 : 1),
    rightCallback: () => step(isRTL() ? 1 : -1),
  })

  document.body.append(dialog)

  return { dialog, stage, caption, counter, close, previous, next, swipe, scrollbar: new ScrollBarHelper() }
}

const removeViewer = (): void => {
  if (!viewer) {
    return
  }

  const { dialog, close, previous, next, swipe } = viewer

  swipe.dispose()
  for (const element of [dialog, close, previous, next]) {
    EventHandler.off(element, 'click')
  }

  EventHandler.off(dialog, 'cancel')
  EventHandler.off(dialog, 'keydown')
  dialog.remove()
  viewer = null
}

const removeMedia = (media: HTMLElement): void => {
  EventHandler.off(media, 'load')
  EventHandler.off(media, 'error')
  media.remove()
}

// Takes the media off the stage, but leaves the picture the user is looking at
// when the next slide is going to slide in over it, and returns that picture.
// It is the second one while the first is still loading under `.lightbox-loading`.
// A video or an embed must stop playing, so it never stays.
const clearStage = (stage: HTMLElement, keep: boolean): HTMLElement | null => {
  const all = SelectorEngine.find(`.${CLASS_NAME_MEDIA}`, stage)
  const visible = all[stage.classList.contains(CLASS_NAME_LOADING) && all.length > 1 ? 1 : 0]
  const kept = keep && visible?.tagName === 'IMG' && !visible.classList.contains(CLASS_NAME_LEAVE) ? visible : null

  for (const media of all) {
    if (media !== kept) {
      removeMedia(media)
    }
  }

  return kept
}

// Moves the old picture out. It leaves the page when the animation that the
// stylesheet gives `.lightbox-media-leave` has ended; with no animation
// (reduced motion, no stylesheet) that is at once.
const leave = (media: HTMLElement): void => {
  media.classList.remove(CLASS_NAME_ENTER)
  media.classList.add(CLASS_NAME_LEAVE)
  const remove = (): void => removeMedia(media)
  void Promise.all(media.getAnimations().map((animation) => animation.finished)).then(remove, remove)
}

/**
 * Class definition
 */

class Lightbox extends BaseComponent {
  declare _element: HTMLElement
  declare _config: ComponentConfig

  constructor(element: ElementSelector, config?: ComponentConfigInput) {
    super(element, config)
  }

  // Getters
  static get Default(): ComponentConfig {
    return Default
  }

  static get DefaultType(): Record<keyof ComponentConfig, string> {
    return DefaultType
  }

  static get NAME(): string {
    return NAME
  }

  // Public
  show(): void {
    if (!this._element || open?.owner === this) {
      return
    }

    const showEvent = EventHandler.trigger(this._element, EVENT_SHOW)
    if (showEvent?.defaultPrevented) {
      return
    }

    // Another lightbox is open: it gives the viewer away without closing the dialog.
    const reuse = Boolean(open)
    if (open) {
      EventHandler.trigger(open.owner._element, EVENT_HIDDEN)
    }

    viewer ??= createViewer()
    const { dialog, close, previous, next, scrollbar } = viewer
    const { label, labelClose, labelPrevious, labelNext } = this._config

    const items = this._items()
    open = { owner: this, items, index: Math.max(0, items.indexOf(this)) }

    dialog.setAttribute('aria-label', label)
    close.setAttribute('aria-label', labelClose)
    previous.setAttribute('aria-label', labelPrevious)
    next.setAttribute('aria-label', labelNext)

    this._render()

    if (!reuse) {
      scrollbar.hide()
      dialog.showModal()
    }

    EventHandler.trigger(this._element, EVENT_SHOWN)
  }

  hide(): void {
    if (!this._element || open?.owner !== this) {
      return
    }

    const hideEvent = EventHandler.trigger(this._element, EVENT_HIDE)
    if (hideEvent?.defaultPrevented) {
      return
    }

    this._close()
    EventHandler.trigger(this._element, EVENT_HIDDEN)
  }

  next(): void {
    if (open?.owner === this) {
      this.to(open.index + 1)
    }
  }

  prev(): void {
    if (open?.owner === this) {
      this.to(open.index - 1)
    }
  }

  to(index: number): void {
    if (open?.owner !== this) {
      return
    }

    const { items, index: from } = open
    const count = items.length
    const target = this._config.loop ? ((index % count) + count) % count : Math.min(count - 1, Math.max(0, index))

    if (target === from) {
      return
    }

    open.index = target
    // The new slide comes from the side the user moved to, as the page reads
    this._render((index > from ? 1 : -1) * (isRTL() ? -1 : 1))
    EventHandler.trigger(this._element, EVENT_SLID, { from, to: target, relatedTarget: items[target]._element })
  }

  dispose(): void {
    if (open?.owner === this) {
      this._close()
    }

    if (!open) {
      removeViewer()
    }

    super.dispose()
  }

  // Private

  // The links of the same gallery, in document order. Read on every open, so
  // links added or removed later need no refresh call.
  _items(): Lightbox[] {
    const { gallery } = this._config

    if (!gallery) {
      return [this]
    }

    // A link with a broken config is left out, so it does not stop the others.
    const items = SelectorEngine.find(SELECTOR_DATA_TOGGLE)
      .flatMap((element) => {
        try {
          return Lightbox.getOrCreateInstance(element)
        } catch (error) {
          console.error(error)
          return []
        }
      })
      .filter((instance) => instance._config.gallery === gallery)

    return items.includes(this) ? items : [this]
  }

  _slide(): Slide {
    const element = this._element
    const { type, caption } = this._config
    const src = this._config.src || element.getAttribute('href') || ''
    const alt = caption || element.getAttribute('aria-label') || element.querySelector('img')?.alt || ''
    const youtube = PATTERN_YOUTUBE.exec(src)
    const vimeo = PATTERN_VIMEO.exec(src)

    if (type === 'image' || type === 'video' || type === 'iframe') {
      return { type: type === 'iframe' && !isWebUrl(src) ? 'image' : type, src, caption, alt }
    }

    if (youtube) {
      return { type: 'iframe', src: `https://www.youtube-nocookie.com/embed/${youtube[1]}?autoplay=1`, caption, alt }
    }

    if (vimeo) {
      return { type: 'iframe', src: `https://player.vimeo.com/video/${vimeo[1]}?autoplay=1`, caption, alt }
    }

    return { type: PATTERN_VIDEO.test(src) ? 'video' : 'image', src, caption, alt }
  }

  _render(direction = 0): void {
    if (!viewer || !open) {
      return
    }

    const { stage, caption, counter, previous, next } = viewer
    const { items, index } = open
    const slide = items[index]._slide()
    const single = items.length < 2

    const old = clearStage(stage, direction !== 0)
    stage.classList.toggle(CLASS_NAME_BACKWARD, direction < 0)
    stage.classList.toggle(CLASS_NAME_LOADING, slide.type === 'image')

    let media: HTMLImageElement | HTMLVideoElement | HTMLIFrameElement

    // The step starts when the new slide can be shown, so the old picture never
    // moves away from an empty stage.
    const enter = (): void => {
      if (media.tagName === 'IMG') {
        stage.classList.remove(CLASS_NAME_LOADING)
      }

      if (old?.isConnected) {
        leave(old)
      }

      if (direction) {
        media.classList.add(CLASS_NAME_ENTER)
      }
    }

    if (slide.type === 'image') {
      media = document.createElement('img')
      media.alt = slide.alt
    } else if (slide.type === 'video') {
      media = document.createElement('video')
      media.controls = true
      media.autoplay = true
      media.playsInline = true
    } else {
      media = document.createElement('iframe')
      media.allow = 'autoplay; fullscreen; picture-in-picture'
      media.allowFullscreen = true
      media.title = slide.alt || this._config.label
    }

    media.className = CLASS_NAME_MEDIA
    media.src = slide.src
    stage.prepend(media)

    if (media instanceof HTMLImageElement && !media.complete) {
      EventHandler.one(media, 'load', enter)
      EventHandler.one(media, 'error', enter)
    } else {
      enter()
    }

    caption.textContent = slide.caption
    caption.hidden = !slide.caption
    counter.textContent = single ? '' : `${index + 1} / ${items.length}`
    previous.hidden = single
    next.hidden = single
    previous.disabled = !this._config.loop && index === 0
    next.disabled = !this._config.loop && index === items.length - 1

    // Load the neighbours ahead, so the next step shows at once.
    for (const offset of single ? [] : [1, -1]) {
      const neighbour = this._config.loop ? items[(index + offset + items.length) % items.length] : items[index + offset]
      const { type, src } = neighbour?._slide() ?? {}
      if (type === 'image') {
        new Image().src = src
      }
    }
  }

  _close(): void {
    open = null

    if (!viewer) {
      return
    }

    // A video or an embed must stop playing; a picture stays while the dialog fades out.
    for (const media of SelectorEngine.find(`video.${CLASS_NAME_MEDIA}, iframe.${CLASS_NAME_MEDIA}`, viewer.stage)) {
      media.remove()
    }

    viewer.dialog.close()
    viewer.scrollbar.reset()
  }
}

/**
 * Data API implementation
 */

// js-docs-start lightbox-init
registerPlugin(Lightbox, {
  triggers: [
    {
      event: EVENT_CLICK_DATA_API,
      selector: SELECTOR_DATA_TOGGLE,
      // A click with a modifier key or another button opens the link the usual way.
      when: (_trigger, event) => !(event as MouseEvent).button && !(event as MouseEvent).metaKey && !(event as MouseEvent).ctrlKey && !(event as MouseEvent).shiftKey,
      preventDefault: 'always',
      action: ({ trigger }) => Lightbox.getOrCreateInstance(trigger).show(),
    },
  ],
})
// js-docs-end lightbox-init

export default Lightbox
export type { ComponentConfig as LightboxConfig, ComponentConfigInput as LightboxConfigInput }
