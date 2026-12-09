import { describe, it, expect, beforeAll, afterEach } from 'vitest'
import Button, { initPressedState } from '../../src/bootstrap/button'
import { init } from '../../src/init'
import { clearFixture, getFixture } from '../helpers/fixture'

describe('Button', () => {
  let fixtureEl: HTMLElement

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  afterEach(() => {
    clearFixture()
  })

  it('should accept element as CSS selector or DOM element', () => {
    fixtureEl.innerHTML = '<button data-bs-toggle="button">Placeholder</button>'
    const buttonEl = fixtureEl.querySelector('[data-bs-toggle="button"]')!
    const buttonBySelector = new Button('[data-bs-toggle="button"]')
    expect(buttonBySelector._element).toBe(buttonEl)
    const buttonByElement = new Button(buttonEl)
    expect(buttonByElement._element).toBe(buttonEl)
  })

  describe('VERSION', () => {
    it('should return plugin version', () => {
      expect(typeof Button.VERSION).toBe('string')
    })
  })

  describe('DATA_KEY', () => {
    it('should return plugin data key', () => {
      expect(Button.DATA_KEY).toBe('bs.button')
    })
  })

  describe('data-api', () => {
    it('should toggle active class on click', () => {
      fixtureEl.innerHTML = ['<button class="btn" data-bs-toggle="button">btn</button>', '<button class="btn testParent" data-bs-toggle="button"><div class="test"></div></button>'].join('')

      const btn = fixtureEl.querySelector('.btn') as HTMLElement
      const divTest = fixtureEl.querySelector('.test') as HTMLElement
      const btnTestParent = fixtureEl.querySelector('.testParent') as HTMLElement

      expect(btn.classList.contains('active')).toBe(false)

      btn.click()
      expect(btn.classList.contains('active')).toBe(true)

      btn.click()
      expect(btn.classList.contains('active')).toBe(false)

      divTest.click()
      expect(btnTestParent.classList.contains('active')).toBe(true)
    })
  })

  describe('toggle', () => {
    it('should toggle aria-pressed', () => {
      fixtureEl.innerHTML = '<button class="btn" data-bs-toggle="button" aria-pressed="false"></button>'

      const btnEl = fixtureEl.querySelector('.btn')!
      const button = new Button(btnEl)

      expect(btnEl.getAttribute('aria-pressed')).toBe('false')
      expect(btnEl.classList.contains('active')).toBe(false)

      button.toggle()

      expect(btnEl.getAttribute('aria-pressed')).toBe('true')
      expect(btnEl.classList.contains('active')).toBe(true)
    })
  })

  describe('initial aria-pressed', () => {
    it('should add aria-pressed to toggle buttons that lack it, based on .active', () => {
      fixtureEl.innerHTML = ['<button class="btn" id="off" data-bs-toggle="button"></button>', '<button class="btn active" id="on" data-bs-toggle="button"></button>', '<button class="btn active" id="keep" data-bs-toggle="button" aria-pressed="false"></button>'].join('')

      initPressedState()

      expect(fixtureEl.querySelector('#off')!.getAttribute('aria-pressed')).toBe('false')
      expect(fixtureEl.querySelector('#on')!.getAttribute('aria-pressed')).toBe('true')
      expect(fixtureEl.querySelector('#keep')!.getAttribute('aria-pressed')).toBe('false')
    })
  })

  describe('root init', () => {
    it('should add aria-pressed to toggle buttons in markup added after the page started', () => {
      fixtureEl.innerHTML = '<div id="fragment"><button class="btn active" data-bs-toggle="button"></button></div><button class="btn" id="outside" data-bs-toggle="button"></button>'

      init(fixtureEl.querySelector('#fragment')!)

      expect(fixtureEl.querySelector('#fragment button')!.getAttribute('aria-pressed')).toBe('true')
      expect(fixtureEl.querySelector('#outside')!.hasAttribute('aria-pressed')).toBe(false)
    })
  })

  describe('dispose', () => {
    it('should dispose a button', () => {
      fixtureEl.innerHTML = '<button class="btn" data-bs-toggle="button"></button>'

      const btnEl = fixtureEl.querySelector('.btn')!
      const button = new Button(btnEl)

      expect(Button.getInstance(btnEl)).not.toBeNull()

      button.dispose()

      expect(Button.getInstance(btnEl)).toBeNull()
    })
  })

  describe('data-tblr-toggle', () => {
    it('should toggle active class via data-tblr-toggle', () => {
      fixtureEl.innerHTML = '<button class="btn" data-tblr-toggle="button">btn</button>'

      const btn = fixtureEl.querySelector('.btn') as HTMLElement

      expect(btn.classList.contains('active')).toBe(false)

      btn.click()
      expect(btn.classList.contains('active')).toBe(true)

      btn.click()
      expect(btn.classList.contains('active')).toBe(false)
    })

    it('should toggle active on child click with data-tblr-toggle', () => {
      fixtureEl.innerHTML = '<button class="btn" data-tblr-toggle="button"><span class="inner">text</span></button>'

      const inner = fixtureEl.querySelector('.inner') as HTMLElement
      const btn = fixtureEl.querySelector('.btn') as HTMLElement

      inner.click()
      expect(btn.classList.contains('active')).toBe(true)
    })
  })

  describe('jQueryInterface', () => {
    const collectionOf = (element: Element) => ({ each: (callback: (this: HTMLElement) => void) => callback.call(element as HTMLElement) })

    it('should create a button without toggling it', () => {
      fixtureEl.innerHTML = '<button class="btn" data-bs-toggle="button"></button>'

      const btnEl = fixtureEl.querySelector('.btn')!
      Button.jQueryInterface.call(collectionOf(btnEl) as never)

      expect(Button.getInstance(btnEl)).toBeInstanceOf(Button)
      expect(btnEl.classList.contains('active')).toBe(false)
    })

    it('should toggle a button', () => {
      fixtureEl.innerHTML = '<button class="btn" data-bs-toggle="button"></button>'

      const btnEl = fixtureEl.querySelector('.btn')!
      Button.jQueryInterface.call(collectionOf(btnEl) as never, 'toggle')

      expect(btnEl.classList.contains('active')).toBe(true)
      expect(btnEl.getAttribute('aria-pressed')).toBe('true')
    })
  })

  describe('getInstance', () => {
    it('should return button instance', () => {
      fixtureEl.innerHTML = '<div></div>'

      const div = fixtureEl.querySelector('div')!
      const button = new Button(div)

      expect(Button.getInstance(div)).toBe(button)
      expect(Button.getInstance(div)).toBeInstanceOf(Button)
    })

    it('should return null when there is no button instance', () => {
      fixtureEl.innerHTML = '<div></div>'
      const div = fixtureEl.querySelector('div')!
      expect(Button.getInstance(div)).toBeNull()
    })
  })

  describe('getOrCreateInstance', () => {
    it('should return button instance', () => {
      fixtureEl.innerHTML = '<div></div>'

      const div = fixtureEl.querySelector('div')!
      const button = new Button(div)

      expect(Button.getOrCreateInstance(div)).toBe(button)
      expect(Button.getOrCreateInstance(div)).toBeInstanceOf(Button)
    })

    it('should return new instance when there is no button instance', () => {
      fixtureEl.innerHTML = '<div></div>'
      const div = fixtureEl.querySelector('div')!

      expect(Button.getInstance(div)).toBeNull()
      expect(Button.getOrCreateInstance(div)).toBeInstanceOf(Button)
    })
  })
})
