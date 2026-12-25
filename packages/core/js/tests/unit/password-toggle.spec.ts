import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import { clearFixture, getFixture } from '../helpers/fixture'
import PasswordToggle from '../../src/password-toggle'

const ICONS = '<i class="password-toggle-show"></i><i class="password-toggle-hide"></i>'
const BUTTON = `<button data-bs-toggle="password" aria-label="Show password">${ICONS}</button>`
const GROUP = `<div class="input-group"><input type="password" value="secret">${BUTTON}</div>`

describe('PasswordToggle', () => {
  let fixtureEl: HTMLElement

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  afterEach(() => {
    clearFixture()
  })

  const button = (): HTMLButtonElement => fixtureEl.querySelector('button')!
  const inputs = (): HTMLInputElement[] => [...fixtureEl.querySelectorAll('input')]
  const types = (): string[] => inputs().map((input) => input.type)

  it('returns the plugin name and the default config', () => {
    expect(PasswordToggle.NAME).toBe('password')
    expect(PasswordToggle.Default).toEqual({ target: null })
    expect(Object.keys(PasswordToggle.DefaultType)).toEqual(Object.keys(PasswordToggle.Default))
  })

  describe('data-api', () => {
    it.each(['bs', 'tblr'])('toggles the field of its own input group with data-%s-toggle', (prefix) => {
      fixtureEl.innerHTML = GROUP.replace('data-bs-', `data-${prefix}-`)

      button().click()
      expect(types()).toEqual(['text'])
      expect(button().classList.contains('password-visible')).toBe(true)

      button().click()
      expect(types()).toEqual(['password'])
      expect(button().classList.contains('password-visible')).toBe(false)
    })

    it('does not submit the form when the button has no type', () => {
      fixtureEl.innerHTML = `<form>${GROUP}</form>`
      const submitted = vi.fn((event: Event) => event.preventDefault())
      fixtureEl.querySelector('form')!.addEventListener('submit', submitted)

      button().click()

      expect(submitted).not.toHaveBeenCalled()
    })

    it('does nothing when the button is disabled', () => {
      fixtureEl.innerHTML = GROUP
      button().classList.add('disabled')

      button().click()

      expect(types()).toEqual(['password'])
    })
  })

  describe('target', () => {
    it.each(['bs', 'tblr'])('toggles every field data-%s-target matches', (prefix) => {
      fixtureEl.innerHTML = `<input type="password" class="pw"><input type="password" class="pw"><input type="password">
        <button data-bs-toggle="password" data-${prefix}-target=".pw">Show</button>`

      button().click()

      expect(types()).toEqual(['text', 'text', 'password'])
    })

    it('brings fields in a different state to the same one', () => {
      fixtureEl.innerHTML = `<input type="text" class="pw"><input type="password" class="pw"><button data-bs-target=".pw">Show</button>`
      const toggle = new PasswordToggle(button())
      expect(toggle.isVisible).toBe(false)

      toggle.toggle()
      expect(types()).toEqual(['text', 'text'])

      toggle.toggle()
      expect(types()).toEqual(['password', 'password'])
    })

    it('does nothing without a field', () => {
      fixtureEl.innerHTML = BUTTON
      const toggle = new PasswordToggle(button())

      toggle.toggle()

      expect(toggle.isVisible).toBe(false)
    })
  })

  describe('state', () => {
    it('keeps the name and flips aria-pressed on a button with an aria-label', () => {
      fixtureEl.innerHTML = GROUP
      const toggle = new PasswordToggle(button())
      expect(button().getAttribute('aria-pressed')).toBe('false')

      toggle.show()

      expect(button().getAttribute('aria-pressed')).toBe('true')
      expect(button().getAttribute('aria-label')).toBe('Show password')
    })

    it('leaves aria-pressed off a button named by its own text', () => {
      fixtureEl.innerHTML = GROUP.replace(' aria-label="Show password"', '')

      new PasswordToggle(button()).show()

      expect(button().hasAttribute('aria-pressed')).toBe(false)
    })

    it('starts visible when the markup shows the password', () => {
      fixtureEl.innerHTML = GROUP.replace('type="password"', 'type="text"')
      const toggle = new PasswordToggle(button())
      expect(toggle.isVisible).toBe(true)

      toggle.toggle()

      expect(types()).toEqual(['password'])
    })

    it('turns off the spell checker and the automatic capitals, unless the markup sets them', () => {
      fixtureEl.innerHTML = GROUP.replace('<input', '<input spellcheck="true"')

      new PasswordToggle(button()).show()

      expect(inputs()[0]!.getAttribute('spellcheck')).toBe('true')
      expect(inputs()[0]!.getAttribute('autocapitalize')).toBe('off')
    })
  })

  describe('change event', () => {
    it('fires once per change and never carries the password', () => {
      fixtureEl.innerHTML = GROUP
      const toggle = new PasswordToggle(button())
      const events: (Event & { visible?: boolean })[] = []
      button().addEventListener('change.bs.password', (event) => events.push(event))

      toggle.show()
      toggle.show()
      toggle.hide()

      expect(events.map((event) => event.visible)).toEqual([true, false])
      expect(JSON.stringify(events)).not.toContain('secret')
    })
  })

  describe('submit', () => {
    it('hides the password before the form goes out', () => {
      fixtureEl.innerHTML = `<form>${GROUP}</form>`
      const toggle = new PasswordToggle(button())
      const form = fixtureEl.querySelector('form')!
      let typeOnSubmit = ''
      form.addEventListener('submit', (event) => {
        event.preventDefault()
        typeOnSubmit = inputs()[0]!.type
      })

      toggle.show()
      form.requestSubmit()

      expect(typeOnSubmit).toBe('password')
      expect(toggle.isVisible).toBe(false)
    })
  })
})
