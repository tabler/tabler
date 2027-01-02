import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest'
import { clearFixture, getFixture } from '../helpers/fixture'
import Chip from '../../src/chip'

describe('Chip', () => {
  let fixtureEl: HTMLElement

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  beforeEach(() => {
    fixtureEl.innerHTML = '<span class="chip">Draft <button type="button" class="chip-dismiss" data-bs-dismiss="chip"></button></span>'
  })

  afterEach(() => {
    clearFixture()
  })

  const chip = (): HTMLElement | null => fixtureEl.querySelector('.chip')
  const button = (): HTMLButtonElement => fixtureEl.querySelector('button')!

  describe('NAME', () => {
    it('should return plugin name', () => {
      expect(Chip.NAME).toBe('chip')
    })
  })

  describe('data-api', () => {
    it('should remove the chip', () => {
      button().click()

      expect(chip()).toBeNull()
    })

    it('should remove the chip via data-tblr-dismiss', () => {
      fixtureEl.innerHTML = '<span class="chip"><button type="button" data-tblr-dismiss="chip"></button></span>'

      button().click()

      expect(chip()).toBeNull()
    })

    it('should remove only the chip that holds the button', () => {
      fixtureEl.insertAdjacentHTML('beforeend', '<span class="chip" id="other">Other</span>')

      button().click()

      expect(fixtureEl.querySelectorAll('.chip')).toHaveLength(1)
      expect(fixtureEl.querySelector('#other')).not.toBeNull()
    })

    it('should remove a deprecated .tag', () => {
      fixtureEl.innerHTML = '<span class="tag">Draft <a href="#" class="btn-close" data-bs-dismiss="chip"></a></span>'

      fixtureEl.querySelector<HTMLElement>('.btn-close')!.click()

      expect(fixtureEl.querySelector('.tag')).toBeNull()
    })

    it('should keep the chip when the button is disabled', () => {
      button().disabled = true

      button().click()

      expect(chip()).not.toBeNull()
    })
  })

  describe('close', () => {
    it('should fire close and closed events', () => {
      const element = chip()!
      const onClose = vi.fn()
      const onClosed = vi.fn()
      element.addEventListener('close.bs.chip', onClose)
      element.addEventListener('closed.bs.chip', onClosed)

      new Chip(element).close()

      expect(onClose).toHaveBeenCalledOnce()
      expect(onClosed).toHaveBeenCalledOnce()
    })

    it('should move focus to the next focusable element when the chip had it', () => {
      fixtureEl.insertAdjacentHTML('beforeend', '<a href="#" id="next">Next</a>')
      button().focus()

      button().click()

      expect(document.activeElement).toBe(fixtureEl.querySelector('#next'))
    })

    it('should move focus to the previous focusable element when nothing follows the chip', () => {
      fixtureEl.insertAdjacentHTML('afterbegin', '<a href="#" id="previous">Previous</a>')
      button().focus()

      button().click()

      expect(document.activeElement).toBe(fixtureEl.querySelector('#previous'))
    })

    it('should keep the chip when the close event is prevented', () => {
      const element = chip()!
      element.addEventListener('close.bs.chip', (event) => event.preventDefault())

      new Chip(element).close()

      expect(chip()).not.toBeNull()
    })
  })
})
