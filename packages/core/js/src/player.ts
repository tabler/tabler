/**
 * --------------------------------------------------------------------------
 * Tabler player.ts
 * Licensed under MIT (https://github.com/tabler/tabler/blob/dev/LICENSE)
 * --------------------------------------------------------------------------
 */

import BaseComponent from './bootstrap/base-component'
import EventHandler from './bootstrap/dom/event-handler'
import Manipulator from './bootstrap/dom/manipulator'
import SelectorEngine from './bootstrap/dom/selector-engine'
import { registerPlugin } from './bootstrap/util/component-functions'
import type { ElementSelector } from './bootstrap/types'

type ComponentConfig = {
  /** `youtube` or `vimeo` for an embedded video; without it the `<video>` or `<audio>` inside is played */
  provider: string | null
  /** the id of the embedded video */
  embedId: string | number | null
  /** the picture shown before an embedded video is loaded; YouTube has its own */
  poster: string | null
  /** the name of the media, for the frame's title and the play button */
  title: string
  /** load an embedded video from the provider's no-tracking address */
  privacy: boolean
  /** seconds the arrow keys move by */
  seekTime: number
  labelPlay: string
  labelPause: string
  labelMute: string
  labelUnmute: string
  labelSeek: string
  labelVolume: string
  labelFullscreen: string
  labelExitFullscreen: string
}

type ComponentConfigInput = Partial<ComponentConfig> & Record<string, unknown>

/**
 * Constants
 */

const NAME = 'player'
const DATA_KEY = 'bs.player'
const EVENT_KEY = `.${DATA_KEY}`

const EVENT_PLAY = `play${EVENT_KEY}`
const EVENT_PAUSE = `pause${EVENT_KEY}`
const EVENT_ENDED = `ended${EVENT_KEY}`

const CLASS_NAME_VIDEO = 'player-video'
const CLASS_NAME_AUDIO = 'player-audio'
const CLASS_NAME_EMBED = 'player-embed'
const CLASS_NAME_READY = 'player-ready'
const CLASS_NAME_PLAYING = 'player-playing'

const SELECTOR_DATA_TOGGLE = Manipulator.dataSelector('toggle', NAME)
const SELECTOR_MEDIA = 'video, audio'
const PROPERTY_VALUE = '--tblr-player-value'

const SELECTOR_ACTION = Manipulator.dataSelector('player-action')

const Default: ComponentConfig = {
  provider: null,
  embedId: null,
  poster: null,
  title: '',
  privacy: true,
  seekTime: 5,
  labelPlay: 'Play',
  labelPause: 'Pause',
  labelMute: 'Mute',
  labelUnmute: 'Unmute',
  labelSeek: 'Seek',
  labelVolume: 'Volume',
  labelFullscreen: 'Full screen',
  labelExitFullscreen: 'Exit full screen',
}

const DefaultType: Record<keyof ComponentConfig, string> = {
  provider: '(string|null)',
  embedId: '(string|number|null)',
  poster: '(string|null)',
  title: 'string',
  privacy: 'boolean',
  seekTime: 'number',
  labelPlay: 'string',
  labelPause: 'string',
  labelMute: 'string',
  labelUnmute: 'string',
  labelSeek: 'string',
  labelVolume: 'string',
  labelFullscreen: 'string',
  labelExitFullscreen: 'string',
}

/**
 * Helpers
 */

// Tabler Icons: player-play and player-pause (filled), volume, volume-off, maximize, minimize
const icon = (paths: string, filled = false): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" class="icon" width="24" height="24" viewBox="0 0 24 24" ${filled ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'} aria-hidden="true">${paths
    .split('|')
    .map((path) => `<path d="${path}"/>`)
    .join('')}</svg>`

const ICON_PLAY = icon('M6 4v16a1 1 0 0 0 1.524 .852l13 -8a1 1 0 0 0 0 -1.704l-13 -8a1 1 0 0 0 -1.524 .852z', true)
const ICON_PAUSE = icon('M9 4h-2a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h2a2 2 0 0 0 2 -2v-12a2 2 0 0 0 -2 -2z|M17 4h-2a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h2a2 2 0 0 0 2 -2v-12a2 2 0 0 0 -2 -2z', true)
const ICON_VOLUME = icon('M15 8a5 5 0 0 1 0 8|M17.7 5a9 9 0 0 1 0 14|M6 15h-2a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1h2l3.5 -4.5a.8 .8 0 0 1 1.5 .5v14a.8 .8 0 0 1 -1.5 .5l-3.5 -4.5')
const ICON_VOLUME_OFF = icon('M15 8a5 5 0 0 1 1.912 4.934m-1.377 2.602a5 5 0 0 1 -.535 .464|M17.7 5a9 9 0 0 1 2.362 11.086m-1.676 2.299a9 9 0 0 1 -.686 .615|M9.069 5.054l.431 -.554a.8 .8 0 0 1 1.5 .5v2m0 4v8a.8 .8 0 0 1 -1.5 .5l-3.5 -4.5h-2a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1h2l1.294 -1.664|M3 3l18 18')
const ICON_MAXIMIZE = icon('M4 8v-2a2 2 0 0 1 2 -2h2|M4 16v2a2 2 0 0 0 2 2h2|M16 4h2a2 2 0 0 1 2 2v2|M16 20h2a2 2 0 0 0 2 -2v-2')
const ICON_MINIMIZE = icon('M15 19v-2a2 2 0 0 1 2 -2h2|M15 5v2a2 2 0 0 0 2 2h2|M5 15h2a2 2 0 0 1 2 2v2|M5 9h2a2 2 0 0 0 2 -2v-2')

/** `75` is `1:15`, `3725` is `1:02:05`. */
const formatTime = (seconds: number): string => {
  const total = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const rest = String(total % 60).padStart(2, '0')

  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`
}

/** The address of the provider's frame, or `null` for a provider this plugin does not know. */
const getEmbedUrl = (provider: string, id: string | number, privacy: boolean, autoplay: boolean): string | null => {
  const embedId = encodeURIComponent(String(id))
  const play = autoplay ? '1' : '0'

  if (provider === 'youtube') {
    return `https://www.youtube${privacy ? '-nocookie' : ''}.com/embed/${embedId}?autoplay=${play}&rel=0`
  }

  if (provider === 'vimeo') {
    return `https://player.vimeo.com/video/${embedId}?autoplay=${play}${privacy ? '&dnt=1' : ''}`
  }

  return null
}

/**
 * Class definition
 */

// A media player in Tabler's own look. Around a `<video>` or an `<audio>` it
// replaces the browser's controls with its own. With a `provider` it shows a
// YouTube or Vimeo video: a picture with a play button first, and the
// provider's frame only after a click. Until then the only request to the
// provider is YouTube's own poster picture, when no `poster` is given.

class Player extends BaseComponent {
  declare _element: HTMLElement
  declare _config: ComponentConfig
  _media: HTMLMediaElement | null = null
  // every part this plugin added, taken out again by dispose()
  _parts: HTMLElement[] = []
  // the media had the browser's controls in the markup
  _hadControls = false
  // the last volume above zero, for unmuting after the slider was moved to zero
  _volume = 1
  _hadTabindex = true
  _abort: AbortController | null = null

  constructor(element: ElementSelector, config?: ComponentConfigInput) {
    super(element, config)

    if (this._element) {
      this._abort = new AbortController()

      if (this._config.provider) {
        this._buildEmbed()
      } else {
        this._buildMedia()
      }
    }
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
  /** Starts the media. For an embedded video it loads the provider's frame. */
  play(): void {
    if (this._media) {
      // A browser may refuse to play without a click; the state then stays "paused".
      this._media.play()?.catch(() => {})
    } else {
      this._loadEmbed(true)
    }
  }

  pause(): void {
    this._media?.pause()
  }

  toggle(): void {
    if (this._media && !this._media.paused) {
      this.pause()
    } else {
      this.play()
    }
  }

  /** Jumps to a time, in seconds. */
  seek(time: number): void {
    const media = this._media

    if (media && Number.isFinite(time)) {
      media.currentTime = Math.min(Math.max(0, time), Number.isFinite(media.duration) ? media.duration : time)
    }
  }

  /** Mutes or unmutes; with no argument it switches. */
  mute(muted?: boolean): void {
    const media = this._media

    if (media) {
      media.muted = muted ?? !(media.muted || media.volume === 0)

      // A volume of zero is silent too: unmuting brings back the last volume that was heard
      if (!media.muted && media.volume === 0) {
        media.volume = this._volume
      }
    }
  }

  /** Opens the video on the whole screen, or leaves it. */
  fullscreen(): void {
    const media = this._media as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null

    if (document.fullscreenElement) {
      document.exitFullscreen()?.catch(() => {})
    } else if (this._element.requestFullscreen) {
      this._element.requestFullscreen()?.catch(() => {})
    } else {
      // An iPhone can put only the video itself on the whole screen
      media?.webkitEnterFullscreen?.()
    }
  }

  dispose(): void {
    this._abort?.abort()

    for (const part of this._parts) {
      part.remove()
    }

    if (this._media && this._hadControls) {
      this._media.controls = true
    }

    if (!this._hadTabindex) {
      this._element.removeAttribute('tabindex')
    }

    this._element.classList.remove(CLASS_NAME_VIDEO, CLASS_NAME_AUDIO, CLASS_NAME_EMBED, CLASS_NAME_READY, CLASS_NAME_PLAYING)
    super.dispose()
  }

  // Private
  _add<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, parent: HTMLElement = this._element): HTMLElementTagNameMap[K] {
    const part = document.createElement(tag)
    part.className = className
    parent.append(part)

    if (parent === this._element) {
      this._parts.push(part)
    }

    return part
  }

  _button(parent: HTMLElement, action: string, className = 'player-button'): HTMLButtonElement {
    const button = this._add('button', className, parent)
    button.type = 'button'
    Manipulator.setDataAttribute(button, 'player-action', action)

    return button
  }

  _range(parent: HTMLElement, className: string, label: string, max: number): HTMLInputElement {
    const range = this._add('input', `player-range ${className}`, parent)
    range.type = 'range'
    range.min = '0'
    range.max = String(max)
    range.step = max === 1 ? '0.05' : 'any'
    range.value = '0'
    range.setAttribute('aria-label', label)

    return range
  }

  _buildMedia(): void {
    const media = SelectorEngine.findOne(SELECTOR_MEDIA, this._element) as HTMLMediaElement | null

    if (!media) {
      return
    }

    const config = this._config
    const signal = this._abort!.signal
    const isVideo = media instanceof HTMLVideoElement

    this._media = media
    this._hadControls = media.controls
    this._hadTabindex = this._element.hasAttribute('tabindex')
    media.controls = false

    if (!this._hadTabindex) {
      this._element.tabIndex = -1
    }

    this._element.classList.add(isVideo ? CLASS_NAME_VIDEO : CLASS_NAME_AUDIO, CLASS_NAME_READY)

    const overlay = isVideo ? this._button(this._element, 'toggle', 'player-overlay') : null
    const controls = this._add('div', 'player-controls')
    const toggle = this._button(controls, 'toggle')
    const current = this._add('span', 'player-time', controls)
    const seek = this._range(controls, 'player-seek', config.labelSeek, 100)
    const duration = this._add('span', 'player-time', controls)
    const mute = this._button(controls, 'mute')
    const volume = this._range(controls, 'player-volume', config.labelVolume, 1)
    const fullscreen = isVideo ? this._button(controls, 'fullscreen') : null

    if (overlay) {
      overlay.innerHTML = ICON_PLAY
      // The same action as the button in the bar, so it is left out of the tab order
      overlay.tabIndex = -1
      overlay.setAttribute('aria-hidden', 'true')
    }

    const setButton = (button: HTMLButtonElement | null, markup: string, label: string): void => {
      if (button && button.getAttribute('aria-label') !== label) {
        button.innerHTML = markup
        button.setAttribute('aria-label', label)
      }
    }

    const setRange = (range: HTMLInputElement, value: number, max: number): void => {
      range.value = String(value)
      range.style.setProperty(PROPERTY_VALUE, `${max ? (value / max) * 100 : 0}%`)
    }

    // One function writes the whole state, whatever changed
    const sync = (): void => {
      const length = Number.isFinite(media.duration) ? media.duration : 0
      const playing = !media.paused && !media.ended
      const silent = media.muted || media.volume === 0

      this._element.classList.toggle(CLASS_NAME_PLAYING, playing)
      setButton(toggle, playing ? ICON_PAUSE : ICON_PLAY, playing ? config.labelPause : config.labelPlay)
      setButton(mute, silent ? ICON_VOLUME_OFF : ICON_VOLUME, silent ? config.labelUnmute : config.labelMute)
      setButton(fullscreen, document.fullscreenElement === this._element ? ICON_MINIMIZE : ICON_MAXIMIZE, document.fullscreenElement === this._element ? config.labelExitFullscreen : config.labelFullscreen)

      current.textContent = formatTime(media.currentTime)
      duration.textContent = formatTime(length)
      seek.max = String(length || 100)
      setRange(seek, media.currentTime, length)
      seek.setAttribute('aria-valuetext', `${current.textContent} / ${duration.textContent}`)
      setRange(volume, silent ? 0 : media.volume, 1)
      volume.setAttribute('aria-valuetext', `${Math.round(Number(volume.value) * 100)}%`)
    }

    for (const type of ['play', 'pause', 'ended', 'timeupdate', 'durationchange', 'loadedmetadata', 'volumechange', 'emptied']) {
      media.addEventListener(type, sync, { signal })
    }

    media.addEventListener('play', () => void EventHandler.trigger(this._element, EVENT_PLAY), { signal })
    media.addEventListener('pause', () => void EventHandler.trigger(this._element, EVENT_PAUSE), { signal })
    media.addEventListener('ended', () => void EventHandler.trigger(this._element, EVENT_ENDED), { signal })
    media.addEventListener(
      'click',
      () => {
        this.toggle()
        // The keys work only with the focus inside the player. The box takes it, not a
        // button: a button would show its focus ring after a click with the mouse.
        this._element.focus({ preventScroll: true })
      },
      { signal },
    )
    // Sent to the element that went full screen, so nothing is left on the document
    this._element.addEventListener('fullscreenchange', sync, { signal })

    seek.addEventListener('input', () => this.seek(Number(seek.value)), { signal })
    volume.addEventListener(
      'input',
      () => {
        media.volume = Number(volume.value)
        media.muted = media.volume === 0
        this._volume = media.volume || this._volume
      },
      { signal },
    )

    this._element.addEventListener(
      'click',
      (event) => {
        const button = (event.target as Element).closest<HTMLElement>(SELECTOR_ACTION)
        const action = button && Manipulator.getAttribute(button, 'player-action')

        if (action === 'toggle') {
          this.toggle()
        } else if (action === 'mute') {
          this.mute()
        } else if (action === 'fullscreen') {
          this.fullscreen()
        }
      },
      { signal },
    )

    this._element.addEventListener('keydown', (event) => this._onKeydown(event), { signal })

    sync()
  }

  _onKeydown(event: KeyboardEvent): void {
    const media = this._media
    const target = event.target as Element

    if (!media || event.altKey || event.ctrlKey || event.metaKey) {
      return
    }

    // The volume slider takes the arrows itself, and a button takes the space bar. On the seek
    // slider the arrows move by `seekTime`: its own step would be 1% of the length.
    const onRange = target.matches('.player-volume')
    const onButton = target.matches('button')
    const step = this._config.seekTime
    const key = event.key.toLowerCase()

    if (key === 'k' || (key === ' ' && !onButton)) {
      this.toggle()
    } else if (key === 'arrowleft' && !onRange) {
      this.seek(media.currentTime - step)
    } else if (key === 'arrowright' && !onRange) {
      this.seek(media.currentTime + step)
    } else if (key === 'm') {
      this.mute()
    } else if (key === 'f' && media instanceof HTMLVideoElement) {
      this.fullscreen()
    } else {
      return
    }

    event.preventDefault()
  }

  _buildEmbed(): void {
    const { provider, embedId, title, labelPlay } = this._config
    const poster = this._config.poster ?? (provider === 'youtube' && embedId !== null ? `https://i.ytimg.com/vi/${encodeURIComponent(String(embedId))}/hqdefault.jpg` : null)

    this._element.classList.add(CLASS_NAME_EMBED, CLASS_NAME_READY)

    if (!poster) {
      // No picture to show first, so the frame is there from the start
      this._loadEmbed(false)
      return
    }

    const button = this._button(this._element, 'toggle', 'player-poster')
    button.setAttribute('aria-label', title ? `${labelPlay}: ${title}` : labelPlay)

    const image = this._add('img', 'player-poster-image', button)
    image.src = poster
    image.alt = ''
    image.loading = 'lazy'

    this._add('span', 'player-overlay', button).innerHTML = ICON_PLAY

    button.addEventListener('click', () => this.play(), { signal: this._abort!.signal })
  }

  _loadEmbed(autoplay: boolean): void {
    const { provider, embedId, title, privacy } = this._config
    const url = provider && embedId !== null ? getEmbedUrl(provider, embedId, privacy, autoplay) : null

    if (!url || SelectorEngine.findOne('iframe', this._element)) {
      return
    }

    for (const part of this._parts) {
      part.remove()
    }

    this._parts = []

    const frame = this._add('iframe', 'player-frame')
    frame.title = title || (provider as string)
    frame.loading = 'lazy'
    frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
    frame.allowFullscreen = true
    // YouTube refuses to play in a frame that sends no referrer
    frame.referrerPolicy = 'strict-origin-when-cross-origin'
    frame.src = url

    if (autoplay) {
      this._element.classList.add(CLASS_NAME_PLAYING)
      EventHandler.trigger(this._element, EVENT_PLAY)
    }
  }
}

/**
 * Data API implementation
 */

// js-docs-start player-init
registerPlugin(Player, { selector: SELECTOR_DATA_TOGGLE })
// js-docs-end player-init

export { formatTime, getEmbedUrl }
export type { ComponentConfig as PlayerConfig, ComponentConfigInput as PlayerConfigInput }
export default Player
