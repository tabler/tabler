import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import { clearFixture, getFixture } from '../helpers/fixture'
import { init } from '../../src/init'
import Player, { formatTime, getEmbedUrl } from '../../src/player'

// A media element with no file: its state is set by hand and the events are sent by the test.
const fake = (media: HTMLMediaElement, state: { paused?: boolean; duration?: number; currentTime?: number }): void => {
  for (const [key, value] of Object.entries(state)) {
    Object.defineProperty(media, key, { value, writable: true, configurable: true })
  }
}

describe('formatTime', () => {
  it('should write minutes and seconds, and hours when there are any', () => {
    expect(formatTime(0)).toBe('0:00')
    expect(formatTime(75)).toBe('1:15')
    expect(formatTime(3725)).toBe('1:02:05')
  })

  it('should read a missing or negative time as zero', () => {
    expect(formatTime(Number.NaN)).toBe('0:00')
    expect(formatTime(Number.POSITIVE_INFINITY)).toBe('0:00')
    expect(formatTime(-5)).toBe('0:00')
  })
})

describe('getEmbedUrl', () => {
  it('should build the YouTube address, without cookies by default', () => {
    expect(getEmbedUrl('youtube', 'abc', true, true)).toBe('https://www.youtube-nocookie.com/embed/abc?autoplay=1&rel=0')
    expect(getEmbedUrl('youtube', 'abc', false, false)).toBe('https://www.youtube.com/embed/abc?autoplay=0&rel=0')
  })

  it('should build the Vimeo address', () => {
    expect(getEmbedUrl('vimeo', 707012696, true, true)).toBe('https://player.vimeo.com/video/707012696?autoplay=1&dnt=1')
    expect(getEmbedUrl('vimeo', 707012696, false, false)).toBe('https://player.vimeo.com/video/707012696?autoplay=0')
  })

  it('should escape the id and refuse an unknown provider', () => {
    expect(getEmbedUrl('youtube', 'a/b?c="', true, false)).toContain('/embed/a%2Fb%3Fc%3D%22?')
    expect(getEmbedUrl('other', 'abc', true, false)).toBeNull()
  })
})

describe('Player', () => {
  let fixtureEl: HTMLElement

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  afterEach(() => {
    clearFixture()
    vi.restoreAllMocks()
  })

  const root = (): HTMLElement => fixtureEl.querySelector<HTMLElement>('.player')!
  const media = (): HTMLMediaElement => fixtureEl.querySelector<HTMLMediaElement>('video, audio')!
  const action = (name: string): HTMLButtonElement => fixtureEl.querySelector<HTMLButtonElement>(`.player-controls [data-bs-player-action="${name}"]`)!
  const video = (attributes = 'controls'): Player => {
    fixtureEl.innerHTML = `<div class="player"><video ${attributes}></video></div>`
    return new Player(root())
  }

  describe('media', () => {
    it('should replace the browser controls with its own', () => {
      video()

      expect(media().controls).toBe(false)
      expect(root().classList.contains('player-video')).toBe(true)
      expect(root().classList.contains('player-ready')).toBe(true)
      expect(action('toggle').getAttribute('aria-label')).toBe('Play')
      expect(action('mute').getAttribute('aria-label')).toBe('Mute')
      expect(action('fullscreen')).not.toBeNull()
      expect(fixtureEl.querySelector('.player-seek')!.getAttribute('aria-label')).toBe('Seek')
    })

    it('should build an audio player without a full screen button or an overlay', () => {
      fixtureEl.innerHTML = '<div class="player"><audio controls></audio></div>'
      new Player(root())

      expect(root().classList.contains('player-audio')).toBe(true)
      expect(action('fullscreen')).toBeNull()
      expect(fixtureEl.querySelector('.player-overlay')).toBeNull()
    })

    it('should do nothing with no media inside', () => {
      fixtureEl.innerHTML = '<div class="player"></div>'
      const player = new Player(root())

      expect(root().children).toHaveLength(0)
      expect(() => player.play()).not.toThrow()
    })

    it('should play and pause from the button, the video and the API', () => {
      const player = video()
      const play = vi.spyOn(media(), 'play').mockResolvedValue()
      const pause = vi.spyOn(media(), 'pause').mockImplementation(() => {})

      action('toggle').click()
      expect(play).toHaveBeenCalledTimes(1)

      fake(media(), { paused: false })
      media().click()
      expect(pause).toHaveBeenCalledTimes(1)
      // The focus goes into the player, so the keys work after a click on the picture
      expect(document.activeElement).toBe(root())

      player.toggle()
      expect(pause).toHaveBeenCalledTimes(2)
    })

    it('should not throw when the browser refuses to play', async () => {
      const player = video()
      vi.spyOn(media(), 'play').mockRejectedValue(new DOMException('', 'NotAllowedError'))

      expect(() => player.play()).not.toThrow()
      await Promise.resolve()
    })

    it('should show the state of the media and send its events', () => {
      video()
      const events: string[] = []
      for (const type of ['play', 'pause', 'ended']) {
        root().addEventListener(`${type}.bs.player`, () => events.push(type))
      }

      fake(media(), { paused: false, duration: 120, currentTime: 30 })
      media().dispatchEvent(new Event('play'))

      expect(root().classList.contains('player-playing')).toBe(true)
      expect(action('toggle').getAttribute('aria-label')).toBe('Pause')

      const [current, duration] = [...fixtureEl.querySelectorAll('.player-time')].map((time) => time.textContent)
      const seek = fixtureEl.querySelector<HTMLInputElement>('.player-seek')!
      expect(current).toBe('0:30')
      expect(duration).toBe('2:00')
      expect(seek.max).toBe('120')
      expect(seek.value).toBe('30')
      expect(seek.style.getPropertyValue('--tblr-player-value')).toBe('25%')

      fake(media(), { paused: true })
      media().dispatchEvent(new Event('pause'))
      media().dispatchEvent(new Event('ended'))

      expect(root().classList.contains('player-playing')).toBe(false)
      expect(events).toEqual(['play', 'pause', 'ended'])
    })

    it('should seek from the slider and keep the time inside the media', () => {
      const player = video()
      fake(media(), { duration: 100, currentTime: 0 })
      const seek = fixtureEl.querySelector<HTMLInputElement>('.player-seek')!

      media().dispatchEvent(new Event('durationchange'))
      seek.value = '40'
      seek.dispatchEvent(new Event('input'))
      expect(media().currentTime).toBe(40)

      player.seek(500)
      expect(media().currentTime).toBe(100)

      player.seek(-5)
      expect(media().currentTime).toBe(0)
    })

    it('should mute from the button and set the volume from the slider', () => {
      const player = video()
      const volume = fixtureEl.querySelector<HTMLInputElement>('.player-volume')!

      action('mute').click()
      media().dispatchEvent(new Event('volumechange'))
      expect(media().muted).toBe(true)
      expect(action('mute').getAttribute('aria-label')).toBe('Unmute')
      expect(volume.value).toBe('0')

      volume.value = '0.5'
      volume.dispatchEvent(new Event('input'))
      expect(media().volume).toBe(0.5)
      media().dispatchEvent(new Event('volumechange'))
      expect(volume.getAttribute('aria-valuetext')).toBe('50%')
      expect(media().muted).toBe(false)

      player.mute(true)
      expect(media().muted).toBe(true)
    })

    it('should bring the last volume back when unmuting after the slider went to zero', () => {
      const player = video()
      const volume = fixtureEl.querySelector<HTMLInputElement>('.player-volume')!
      const set = (value: string): void => {
        volume.value = value
        volume.dispatchEvent(new Event('input'))
        media().dispatchEvent(new Event('volumechange'))
      }

      set('0.4')
      set('0')
      expect(action('mute').getAttribute('aria-label')).toBe('Unmute')

      action('mute').click()
      media().dispatchEvent(new Event('volumechange'))
      expect(media().muted).toBe(false)
      expect(media().volume).toBeCloseTo(0.4)
      expect(action('mute').getAttribute('aria-label')).toBe('Mute')

      // A volume of zero set from outside, with nothing to go back to
      media().volume = 0
      player.mute(false)
      expect(media().volume).toBeCloseTo(0.4)
    })

    it('should take the keyboard: k, the arrows and m', () => {
      video('controls data-x')
      const play = vi.spyOn(media(), 'play').mockResolvedValue()
      fake(media(), { duration: 100, currentTime: 50 })
      const press = (key: string, target: Element = root()): KeyboardEvent => {
        const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
        target.dispatchEvent(event)
        return event
      }

      expect(press('k').defaultPrevented).toBe(true)
      expect(play).toHaveBeenCalledTimes(1)

      press('ArrowRight')
      expect(media().currentTime).toBe(55)

      press('ArrowLeft')
      press('ArrowLeft')
      expect(media().currentTime).toBe(45)

      press('m')
      expect(media().muted).toBe(true)

      // On the seek slider the arrows move by seekTime too; the volume slider moves itself
      const seek = fixtureEl.querySelector('.player-seek')!
      expect(press('ArrowRight', seek).defaultPrevented).toBe(true)
      expect(media().currentTime).toBe(50)
      expect(press('ArrowRight', fixtureEl.querySelector('.player-volume')!).defaultPrevented).toBe(false)
      expect(media().currentTime).toBe(50)
      expect(press(' ', action('mute')).defaultPrevented).toBe(false)
      expect(press('x').defaultPrevented).toBe(false)
    })

    it('should use the seekTime option and the labels', () => {
      fixtureEl.innerHTML = '<div class="player" data-bs-seek-time="10" data-bs-label-play="Odtwórz"><video></video></div>'
      new Player(root())
      fake(media(), { duration: 100, currentTime: 50 })

      root().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))

      expect(media().currentTime).toBe(60)
      expect(action('toggle').getAttribute('aria-label')).toBe('Odtwórz')
    })

    it('should ask for the full screen', () => {
      const player = video()
      const request = vi.spyOn(root(), 'requestFullscreen').mockResolvedValue()

      action('fullscreen').click()
      player.fullscreen()

      expect(request).toHaveBeenCalledTimes(2)
    })

    it('should put the markup back on dispose', () => {
      const player = video()
      const play = vi.spyOn(media(), 'play').mockResolvedValue()

      player.dispose()

      expect(root().children).toHaveLength(1)
      expect(root().className).toBe('player')
      expect(root().hasAttribute('tabindex')).toBe(false)
      expect(media().controls).toBe(true)
      media().click()
      expect(play).not.toHaveBeenCalled()
    })

    it('should leave a video without controls in the markup as it was', () => {
      const player = video('')
      player.dispose()

      expect(media().controls).toBe(false)
    })
  })

  describe('embed', () => {
    const embed = (attributes: string): Player => {
      fixtureEl.innerHTML = `<div class="player" ${attributes}></div>`
      return new Player(root())
    }
    const frame = (): HTMLIFrameElement | null => fixtureEl.querySelector('iframe')

    it('should show the YouTube picture first and load nothing else', () => {
      embed('data-bs-provider="youtube" data-bs-embed-id="abc" data-bs-title="Intro"')

      const poster = fixtureEl.querySelector<HTMLButtonElement>('.player-poster')!
      expect(root().classList.contains('player-embed')).toBe(true)
      expect(poster.getAttribute('aria-label')).toBe('Play: Intro')
      expect(poster.querySelector('img')!.getAttribute('src')).toBe('https://i.ytimg.com/vi/abc/hqdefault.jpg')
      expect(frame()).toBeNull()
    })

    it('should load the frame on a click and send the play event', () => {
      embed('data-bs-provider="youtube" data-bs-embed-id="abc" data-bs-title="Intro"')
      const played = vi.fn()
      root().addEventListener('play.bs.player', played)

      fixtureEl.querySelector<HTMLButtonElement>('.player-poster')!.click()

      expect(fixtureEl.querySelector('.player-poster')).toBeNull()
      expect(frame()!.getAttribute('src')).toBe('https://www.youtube-nocookie.com/embed/abc?autoplay=1&rel=0')
      expect(frame()!.title).toBe('Intro')
      expect(frame()!.allowFullscreen).toBe(true)
      expect(root().classList.contains('player-playing')).toBe(true)
      expect(played).toHaveBeenCalledTimes(1)
    })

    it('should load the frame once', () => {
      const player = embed('data-bs-provider="youtube" data-bs-embed-id="abc"')

      player.play()
      player.play()

      expect(fixtureEl.querySelectorAll('iframe')).toHaveLength(1)
    })

    it('should show a Vimeo frame at once when it has no picture', () => {
      embed('data-bs-provider="vimeo" data-bs-embed-id="707012696"')

      expect(fixtureEl.querySelector('.player-poster')).toBeNull()
      expect(frame()!.getAttribute('src')).toBe('https://player.vimeo.com/video/707012696?autoplay=0&dnt=1')
      expect(frame()!.title).toBe('vimeo')
      expect(root().classList.contains('player-playing')).toBe(false)
    })

    it('should use the poster option and the privacy option', () => {
      embed('data-bs-provider="vimeo" data-bs-embed-id="1" data-bs-poster="/poster.jpg" data-bs-privacy="false"')

      const poster = fixtureEl.querySelector<HTMLButtonElement>('.player-poster')!
      expect(poster.querySelector('img')!.getAttribute('src')).toBe('/poster.jpg')

      poster.click()
      expect(frame()!.getAttribute('src')).toBe('https://player.vimeo.com/video/1?autoplay=1')
    })

    it('should build nothing for an unknown provider or a missing id', () => {
      embed('data-bs-provider="other" data-bs-embed-id="1"')
      expect(frame()).toBeNull()

      embed('data-bs-provider="vimeo"')
      expect(frame()).toBeNull()
    })

    it('should take the frame out on dispose', () => {
      const player = embed('data-bs-provider="youtube" data-bs-embed-id="abc"')
      player.play()
      player.dispose()

      expect(root().children).toHaveLength(0)
      expect(root().className).toBe('player')
    })
  })

  describe('data-api', () => {
    it('should start on its own from data-bs-toggle', () => {
      fixtureEl.innerHTML = '<div class="player" data-bs-toggle="player"><video controls></video></div>'
      init(fixtureEl)

      expect(Player.getInstance(root())).toBeInstanceOf(Player)
      expect(fixtureEl.querySelector('.player-controls')).not.toBeNull()
    })
  })
})
