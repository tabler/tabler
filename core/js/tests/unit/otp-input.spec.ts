import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest'
import { init } from '../../src/init'
import { clearFixture, getFixture } from '../helpers/fixture'
import OtpInput from '../../src/otp-input'

const beforeInput = (input: HTMLInputElement, options: { inputType: string; data?: string }): InputEvent => {
  const event = new InputEvent('beforeinput', { cancelable: true, bubbles: true, ...options })
  input.dispatchEvent(event)
  return event
}

const typeInto = (input: HTMLInputElement, value: string): void => {
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

// Firefox gives a synthetic paste event an empty `clipboardData`, so set it on the event itself
const paste = (input: HTMLInputElement, text: string): ClipboardEvent => {
  const clipboardData = new DataTransfer()
  clipboardData.setData('text/plain', text)
  const event = new ClipboardEvent('paste', { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'clipboardData', { value: clipboardData })
  input.dispatchEvent(event)
  return event
}

const pointerDownOnSlot = (input: HTMLInputElement, slot: HTMLElement): void => {
  const rect = slot.getBoundingClientRect()
  input.dispatchEvent(new PointerEvent('pointerdown', { clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2, cancelable: true, bubbles: true }))
}

// The test page loads no stylesheet, so `.otp-slot` has no real flex layout;
// force a horizontal row of fixed-width slots for coordinate-based hit tests.
const layoutSlotsHorizontally = (container: HTMLElement, slotWidth = 40): void => {
  container.style.display = 'inline-flex'
  for (const slot of container.querySelectorAll<HTMLElement>('.otp-slot')) {
    slot.style.display = 'inline-block'
    slot.style.flex = 'none'
    slot.style.width = `${slotWidth}px`
  }
}

describe('OtpInput', () => {
  let fixtureEl: HTMLElement

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  beforeEach(() => {
    fixtureEl.innerHTML = '<div class="otp" data-bs-toggle="otp"><input type="text" /></div>'
  })

  afterEach(() => {
    clearFixture()
  })

  const otp = (): HTMLElement => fixtureEl.querySelector('.otp')!
  const input = (): HTMLInputElement => fixtureEl.querySelector('input')!
  const slots = (): HTMLElement[] => [...fixtureEl.querySelectorAll('.otp-slot')]

  describe('NAME', () => {
    it('should return the plugin name', () => {
      expect(OtpInput.NAME).toBe('otpInput')
    })
  })

  describe('constructor', () => {
    it('should default the length to 6 with no maxlength or option', () => {
      new OtpInput(otp())
      expect(slots()).toHaveLength(6)
      expect(input().getAttribute('maxlength')).toBe('6')
    })

    it('should read the length from the native maxlength', () => {
      input().setAttribute('maxlength', '4')
      new OtpInput(otp())
      expect(slots()).toHaveLength(4)
    })

    it('should let data-bs-length override maxlength', () => {
      input().setAttribute('maxlength', '4')
      otp().setAttribute('data-bs-length', '8')
      new OtpInput(otp())
      expect(slots()).toHaveLength(8)
      expect(input().getAttribute('maxlength')).toBe('8')
    })

    it('should default the length to the sum of groups when length is not set', () => {
      otp().setAttribute('data-bs-groups', '[4,4]')
      new OtpInput(otp())
      expect(slots()).toHaveLength(8)
      expect(input().getAttribute('maxlength')).toBe('8')
    })

    it('should let the native maxlength override the sum of groups', () => {
      input().setAttribute('maxlength', '6')
      otp().setAttribute('data-bs-groups', '[3]')
      new OtpInput(otp())
      expect(slots()).toHaveLength(6)
    })

    it('should set inputmode and pattern from the type option', () => {
      otp().setAttribute('data-bs-type', 'alphanumeric')
      new OtpInput(otp())
      expect(input().getAttribute('inputmode')).toBe('text')
      expect(input().getAttribute('pattern')).toBe('[A-Za-z0-9]*')
    })

    it('should default autocomplete to one-time-code', () => {
      new OtpInput(otp())
      expect(input().getAttribute('autocomplete')).toBe('one-time-code')
    })

    it('should keep an author-supplied autocomplete', () => {
      input().setAttribute('autocomplete', 'off')
      new OtpInput(otp())
      expect(input().getAttribute('autocomplete')).toBe('off')
    })

    it('should mark the wrapper as rendered', () => {
      new OtpInput(otp())
      expect(otp().classList.contains('otp-rendered')).toBe(true)
    })

    it('should sanitize a pre-filled value', () => {
      input().value = '12-34'
      new OtpInput(otp())
      expect(input().value).toBe('1234')
    })

    it('should do nothing without an inner input', () => {
      fixtureEl.innerHTML = '<div class="otp" data-bs-toggle="otp"></div>'
      expect(() => new OtpInput(otp())).not.toThrow()
    })
  })

  describe('value handling', () => {
    it('getValue should reflect the input value', () => {
      const instance = new OtpInput(otp())
      typeInto(input(), '123456')
      expect(instance.getValue()).toBe('123456')
    })

    it('setValue should render into the slots', () => {
      const instance = new OtpInput(otp())
      instance.setValue('123456')
      expect(slots().map((slot) => slot.textContent)).toEqual(['1', '2', '3', '4', '5', '6'])
    })

    it('setValue should sanitize and truncate', () => {
      const instance = new OtpInput(otp())
      instance.setValue('1a2b3c4d5e6f7g')
      expect(instance.getValue()).toBe('123456')
    })

    it('setValue should accept a number', () => {
      const instance = new OtpInput(otp())
      instance.setValue(123)
      expect(instance.getValue()).toBe('123')
    })

    it('clear should empty the value and focus the input', () => {
      const instance = new OtpInput(otp())
      instance.setValue('123456')
      instance.clear()
      expect(instance.getValue()).toBe('')
      expect(document.activeElement).toBe(input())
    })
  })

  describe('input handling', () => {
    it('should strip disallowed characters from a pasted value', () => {
      new OtpInput(otp())
      typeInto(input(), '123-456')
      expect(input().value).toBe('123456')
    })

    it('should sanitise a pasted text before cutting it to the length', () => {
      new OtpInput(otp())
      const spy = vi.fn()
      otp().addEventListener('complete.bs.otpInput', spy)

      const event = paste(input(), ' 123-456')

      expect(event.defaultPrevented).toBe(true)
      expect(input().value).toBe('123456')
      expect(spy).toHaveBeenCalledTimes(1)
    })

    it('should replace the whole selection with a shorter pasted text', () => {
      const instance = new OtpInput(otp())
      instance.setValue('123456')
      input().focus()

      input().setSelectionRange(1, 4)
      paste(input(), '9')
      expect(input().value).toBe('1956')

      input().setSelectionRange(0, 4)
      paste(input(), '78')
      expect(input().value).toBe('78')
    })

    it('should replace a full value with a pasted whole code', () => {
      const instance = new OtpInput(otp())
      instance.setValue('123456')
      input().focus()
      paste(input(), '999999')
      expect(input().value).toBe('999999')

      instance.setValue('12')
      input().focus()
      paste(input(), '987654')
      expect(input().value).toBe('987654')
    })

    it('should keep letters for an alphanumeric type', () => {
      otp().setAttribute('data-bs-type', 'alphanumeric')
      new OtpInput(otp())
      typeInto(input(), 'aB3-xZ9')
      expect(input().value).toBe('aB3xZ9')
    })

    it('should truncate a pasted value to the slot count', () => {
      otp().setAttribute('data-bs-length', '4')
      new OtpInput(otp())
      typeInto(input(), '123456')
      expect(input().value).toBe('1234')
    })
  })

  describe('interaction', () => {
    it('should overwrite the active slot when typing', () => {
      new OtpInput(otp())
      input().focus()
      beforeInput(input(), { inputType: 'insertText', data: '1' })
      beforeInput(input(), { inputType: 'insertText', data: '2' })
      expect(input().value).toBe('12')
      expect(input().selectionStart).toBe(2)
    })

    it('should swallow a disallowed character on beforeinput', () => {
      new OtpInput(otp())
      input().focus()
      const event = beforeInput(input(), { inputType: 'insertText', data: '#' })
      expect(event.defaultPrevented).toBe(true)
      expect(input().value).toBe('')
    })

    it('should delete the previous character on backspace with a collapsed caret', () => {
      const instance = new OtpInput(otp())
      instance.setValue('123')
      input().setSelectionRange(3, 3)
      beforeInput(input(), { inputType: 'deleteContentBackward' })
      expect(input().value).toBe('12')
      expect(input().selectionStart).toBe(2)
    })

    it('should clear a selected slot on backspace', () => {
      const instance = new OtpInput(otp())
      instance.setValue('123')
      input().setSelectionRange(1, 2)
      beforeInput(input(), { inputType: 'deleteContentBackward' })
      expect(input().value).toBe('13')
      expect(input().selectionStart).toBe(1)
    })

    it('should do nothing on backspace at the start of an empty field', () => {
      new OtpInput(otp())
      input().setSelectionRange(0, 0)
      const event = beforeInput(input(), { inputType: 'deleteContentBackward' })
      expect(event.defaultPrevented).toBe(true)
      expect(input().value).toBe('')
    })

    it('should clear a selected slot on delete without shifting the caret', () => {
      const instance = new OtpInput(otp())
      instance.setValue('123456')
      input().setSelectionRange(3, 4)
      beforeInput(input(), { inputType: 'deleteContentForward' })
      expect(input().value).toBe('12356')
      expect(input().selectionStart).toBe(3)
    })

    it('should delete the next character on delete with a collapsed caret', () => {
      const instance = new OtpInput(otp())
      instance.setValue('123')
      input().setSelectionRange(1, 1)
      beforeInput(input(), { inputType: 'deleteContentForward' })
      expect(input().value).toBe('13')
      expect(input().selectionStart).toBe(1)
    })

    it('should do nothing on delete at the end of the value', () => {
      const instance = new OtpInput(otp())
      instance.setValue('123')
      input().setSelectionRange(3, 3)
      const event = beforeInput(input(), { inputType: 'deleteContentForward' })
      expect(event.defaultPrevented).toBe(true)
      expect(input().value).toBe('123')
    })

    it('should select the first empty slot on keyboard focus', () => {
      const instance = new OtpInput(otp())
      instance.setValue('12')
      input().focus()
      expect(input().selectionStart).toBe(2)
      expect(input().selectionEnd).toBe(2)
    })

    it('should select the last slot on focus when the value is full', () => {
      const instance = new OtpInput(otp())
      instance.setValue('123456')
      input().focus()
      expect(input().selectionStart).toBe(5)
      expect(input().selectionEnd).toBe(6)
    })

    it('should position the caret from a tap on a slot', () => {
      const instance = new OtpInput(otp())
      layoutSlotsHorizontally(otp())
      instance.setValue('123456')
      input().focus()
      pointerDownOnSlot(input(), slots()[2])
      expect(input().selectionStart).toBe(2)
    })

    it('should clamp a tap past the filled slots to the first empty one', () => {
      const instance = new OtpInput(otp())
      layoutSlotsHorizontally(otp())
      instance.setValue('12')
      input().focus()
      pointerDownOnSlot(input(), slots()[5])
      expect(input().selectionStart).toBe(2)
    })

    it('should mirror the tap position in RTL', () => {
      otp().setAttribute('dir', 'rtl')
      const instance = new OtpInput(otp())
      layoutSlotsHorizontally(otp())
      instance.setValue('123456')
      input().focus()
      pointerDownOnSlot(input(), slots()[4])
      expect(input().selectionStart).toBe(4)
    })
  })

  describe('mask', () => {
    it('should render slots as the mask character while keeping the real value', () => {
      otp().setAttribute('data-bs-mask', 'true')
      const instance = new OtpInput(otp())
      instance.setValue('123456')
      expect(instance.getValue()).toBe('123456')
      expect(slots().every((slot) => slot.textContent === '•')).toBe(true)
    })

    it('should never switch the input to type=password', () => {
      otp().setAttribute('data-bs-mask', 'true')
      new OtpInput(otp())
      expect(input().type).toBe('text')
    })
  })

  describe('groups and separator', () => {
    it('should render one separator between two groups', () => {
      otp().setAttribute('data-bs-groups', '[3,3]')
      new OtpInput(otp())
      expect(slots()).toHaveLength(6)
      expect(fixtureEl.querySelectorAll('.otp-separator')).toHaveLength(1)
    })

    it('should use a custom separator character', () => {
      otp().setAttribute('data-bs-groups', '[3,3]')
      otp().setAttribute('data-bs-separator', '-')
      new OtpInput(otp())
      expect(fixtureEl.querySelector('.otp-separator')!.textContent).toBe('-')
    })
  })

  describe('events', () => {
    it('should trigger complete.bs.otpInput when the value fills every slot', () => {
      new OtpInput(otp())
      const spy = vi.fn()
      otp().addEventListener('complete.bs.otpInput', spy)

      typeInto(input(), '123456')

      expect(spy).toHaveBeenCalledTimes(1)
      expect((spy.mock.calls[0][0] as Event & { value: string }).value).toBe('123456')
    })

    it('should trigger complete.bs.otpInput again for a value filled in one step after clear()', () => {
      const instance = new OtpInput(otp())
      const spy = vi.fn()
      otp().addEventListener('complete.bs.otpInput', spy)

      instance.setValue('123456')
      instance.clear()
      instance.setValue('654321')

      expect(spy).toHaveBeenCalledTimes(2)
    })

    it('should trigger input.bs.otpInput on every change', () => {
      new OtpInput(otp())
      const spy = vi.fn()
      otp().addEventListener('input.bs.otpInput', spy)

      typeInto(input(), '12')

      expect(spy).toHaveBeenCalledTimes(1)
      expect((spy.mock.calls[0][0] as Event & { value: string }).value).toBe('12')
    })

    it('should fire a native input event on the field for typing, deleting and pasting', () => {
      new OtpInput(otp())
      const spy = vi.fn()
      input().addEventListener('input', spy)
      input().focus()

      beforeInput(input(), { inputType: 'insertText', data: '1' })
      beforeInput(input(), { inputType: 'deleteContentBackward' })

      paste(input(), '123456')

      expect(spy).toHaveBeenCalledTimes(3)
      expect(input().value).toBe('123456')
    })

    it('should handle its own native input event only once', () => {
      new OtpInput(otp())
      const spy = vi.fn()
      otp().addEventListener('input.bs.otpInput', spy)
      input().focus()

      beforeInput(input(), { inputType: 'insertText', data: '1' })

      expect(spy).toHaveBeenCalledTimes(1)
    })

    it('should fire a native change event on blur when the value changed', () => {
      new OtpInput(otp())
      const spy = vi.fn()
      input().addEventListener('change', spy)

      input().focus()
      input().blur()
      expect(spy).not.toHaveBeenCalled()

      input().focus()
      beforeInput(input(), { inputType: 'insertText', data: '4' })
      input().blur()
      expect(spy).toHaveBeenCalledTimes(1)
    })

    it('should not repeat a change the browser already fired', () => {
      new OtpInput(otp())
      const spy = vi.fn()
      input().focus()
      beforeInput(input(), { inputType: 'insertText', data: '4' })
      input().dispatchEvent(new Event('change', { bubbles: true }))
      input().addEventListener('change', spy)
      input().blur()

      expect(spy).not.toHaveBeenCalled()
    })

    it('should not trigger input.bs.otpInput from setValue', () => {
      const instance = new OtpInput(otp())
      const spy = vi.fn()
      otp().addEventListener('input.bs.otpInput', spy)

      instance.setValue('123456')

      expect(spy).not.toHaveBeenCalled()
    })
  })

  describe('selectionchange', () => {
    it('should listen on document when the input is focused before construction', () => {
      input().focus()
      const add = vi.spyOn(document, 'addEventListener')
      const instance = new OtpInput(otp())

      expect(add.mock.calls.filter(([type]) => type === 'selectionchange')).toHaveLength(1)

      instance.dispose()
      add.mockRestore()
    })

    it('should listen on document only while the input is focused', () => {
      const add = vi.spyOn(document, 'addEventListener')
      const remove = vi.spyOn(document, 'removeEventListener')
      const instance = new OtpInput(otp())
      const added = (): number => add.mock.calls.filter(([type]) => type === 'selectionchange').length
      const removed = (): number => remove.mock.calls.filter(([type]) => type === 'selectionchange').length

      expect(added()).toBe(0)

      input().focus()
      expect(added()).toBe(1)

      input().blur()
      expect(removed()).toBe(1)

      instance.dispose()
      add.mockRestore()
      remove.mockRestore()
    })
  })

  describe('dispose', () => {
    it('should remove the rendered slots and instance', () => {
      const instance = new OtpInput(otp())
      instance.dispose()

      expect(OtpInput.getInstance(otp())).toBeNull()
      expect(fixtureEl.querySelectorAll('.otp-slot')).toHaveLength(0)
      expect(otp().classList.contains('otp-rendered')).toBe(false)
    })

    it('should stop reacting to input after dispose', () => {
      const instance = new OtpInput(otp())
      instance.dispose()

      const event = beforeInput(input(), { inputType: 'insertText', data: '1' })
      expect(event.defaultPrevented).toBe(false)
    })
  })

  describe('audit fixes', () => {
    it('fires complete once when the value becomes full', () => {
      new OtpInput(otp())
      const spy = vi.fn()
      otp().addEventListener('complete.bs.otpInput', spy)

      typeInto(input(), '123456')
      input().setSelectionRange(5, 6)
      beforeInput(input(), { inputType: 'insertText', data: '9' })

      expect(spy).toHaveBeenCalledTimes(1)

      input().setSelectionRange(5, 6)
      beforeInput(input(), { inputType: 'deleteContentBackward' })
      input().setSelectionRange(5, 5)
      beforeInput(input(), { inputType: 'insertText', data: '7' })

      expect(spy).toHaveBeenCalledTimes(2)
    })

    it('fires no input event for a Delete past the end or a Backspace at the start', () => {
      new OtpInput(otp())
      const spy = vi.fn()
      otp().addEventListener('input.bs.otpInput', spy)
      typeInto(input(), '12')
      spy.mockClear()

      input().setSelectionRange(2, 2)
      beforeInput(input(), { inputType: 'deleteContentForward' })
      input().setSelectionRange(0, 0)
      beforeInput(input(), { inputType: 'deleteContentBackward' })

      expect(spy).not.toHaveBeenCalled()
    })

    it('clamps an unusable length to a sane slot count', () => {
      otp().setAttribute('data-bs-length', '-3')
      new OtpInput(otp())
      expect(fixtureEl.querySelectorAll('.otp-slot').length).toBe(6)

      fixtureEl.innerHTML = '<div class="otp" data-bs-toggle="otp" data-bs-length="1000000"><input type="text" /></div>'
      new OtpInput(otp())
      expect(fixtureEl.querySelectorAll('.otp-slot').length).toBe(32)
    })

    it('forgets a tap that never focused the input', () => {
      const instance = new OtpInput(otp())
      layoutSlotsHorizontally(otp())
      instance.setValue('123')
      pointerDownOnSlot(input(), slots()[1])
      input().dispatchEvent(new PointerEvent('pointercancel', { bubbles: true }))
      input().focus()
      expect(input().selectionStart).toBe(3)

      input().blur()
      pointerDownOnSlot(input(), slots()[1])
      input().dispatchEvent(new MouseEvent('click', { bubbles: true }))
      input().focus()
      expect(input().selectionStart).toBe(3)
    })

    it('replaces a multi-slot selection with the typed character', () => {
      const instance = new OtpInput(otp())
      instance.setValue('123456')
      input().setSelectionRange(1, 4)
      beforeInput(input(), { inputType: 'insertText', data: '9' })
      expect(input().value).toBe('1956')
      expect(input().selectionStart).toBe(2)
    })

    it('leaves the value alone during IME composition and sanitizes on compositionend', () => {
      new OtpInput(otp())
      const spy = vi.fn()
      otp().addEventListener('input.bs.otpInput', spy)
      input().focus()

      input().value = '1a'
      input().dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true, inputType: 'insertCompositionText' }))
      expect(input().value).toBe('1a')
      expect(spy).not.toHaveBeenCalled()

      input().dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }))
      expect(input().value).toBe('1')
      expect(spy).toHaveBeenCalledTimes(1)

      input().dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertCompositionText' }))
      expect(spy).toHaveBeenCalledTimes(1)
    })

    it('turns an email input into a text input', () => {
      fixtureEl.innerHTML = '<div class="otp" data-bs-toggle="otp"><input type="email" /></div>'
      new OtpInput(otp())

      expect(input().type).toBe('text')
      expect(() => input().setSelectionRange(0, 0)).not.toThrow()
    })
  })

  describe('focus and selection', () => {
    it('focus() should focus the input and select the first empty slot', () => {
      const instance = new OtpInput(otp())
      instance.setValue('12')

      instance.focus()

      expect(document.activeElement).toBe(input())
      expect(input().selectionStart).toBe(2)
      expect(slots()[2].classList.contains('otp-slot-active')).toBe(true)
    })

    it('focus() should forget a tap that never focused the input', () => {
      const instance = new OtpInput(otp())
      layoutSlotsHorizontally(otp())
      instance.setValue('123456')
      pointerDownOnSlot(input(), slots()[1])

      instance.focus()

      expect(input().selectionStart).toBe(5)
    })

    it('should place the caret on the tapped slot once a tap focuses the input', () => {
      const instance = new OtpInput(otp())
      layoutSlotsHorizontally(otp())
      instance.setValue('123456')

      pointerDownOnSlot(input(), slots()[2])
      input().focus()

      expect(input().selectionStart).toBe(2)
      expect(slots()[2].classList.contains('otp-slot-active')).toBe(true)
    })

    it('should move the active slot when the selection changes in the focused input', () => {
      const instance = new OtpInput(otp())
      instance.setValue('123456')
      input().focus()

      input().setSelectionRange(1, 2)
      document.dispatchEvent(new Event('selectionchange'))

      expect(slots()[1].classList.contains('otp-slot-active')).toBe(true)
      expect(slots()[5].classList.contains('otp-slot-active')).toBe(false)
    })

    it('should ignore a selection change while another element has focus', () => {
      fixtureEl.insertAdjacentHTML('beforeend', '<button type="button">Other</button>')
      const instance = new OtpInput(otp())
      instance.setValue('123456')
      fixtureEl.querySelector('button')!.focus()
      const render = vi.spyOn(instance, '_render')

      document.dispatchEvent(new Event('selectionchange'))

      expect(render).not.toHaveBeenCalled()
    })
  })

  describe('paste edge cases', () => {
    it('should leave an empty paste to the browser', () => {
      new OtpInput(otp())

      expect(paste(input(), '').defaultPrevented).toBe(false)
      expect(input().value).toBe('')
    })

    it('should leave a paste into a read-only input to the browser', () => {
      input().readOnly = true
      new OtpInput(otp())

      expect(paste(input(), '123456').defaultPrevented).toBe(false)
      expect(input().value).toBe('')
    })

    it('should keep the value when the pasted text has no allowed character', () => {
      const instance = new OtpInput(otp())
      instance.setValue('12')
      const spy = vi.fn()
      otp().addEventListener('input.bs.otpInput', spy)

      expect(paste(input(), '--').defaultPrevented).toBe(true)
      expect(input().value).toBe('12')
      expect(spy).not.toHaveBeenCalled()
    })
  })

  describe('paste of a text longer than the code', () => {
    it('should take the code from a whole SMS that holds another digit', () => {
      new OtpInput(otp())
      const spy = vi.fn()
      otp().addEventListener('complete.bs.otpInput', spy)

      paste(input(), 'Your code is valid for 5 minutes: 548392')

      expect(input().value).toBe('548392')
      expect(spy).toHaveBeenCalledTimes(1)
      expect(spy.mock.calls[0][0].value).toBe('548392')
    })

    it('should take the code from a WebOTP SMS that repeats it', () => {
      new OtpInput(otp())
      const spy = vi.fn()
      otp().addEventListener('complete.bs.otpInput', spy)

      paste(input(), 'Your code is 548392.\n\n@example.com #548392')

      expect(input().value).toBe('548392')
      expect(spy).toHaveBeenCalledTimes(1)
    })

    it('should take an alphanumeric code from a sentence', () => {
      otp().setAttribute('data-bs-type', 'alphanumeric')
      new OtpInput(otp())

      paste(input(), 'Your code is AB12CD.')

      expect(input().value).toBe('AB12CD')
    })

    it('should not fill the field when the text holds no run of the code length', () => {
      const instance = new OtpInput(otp())
      instance.setValue('12')
      const onInput = vi.fn()
      const complete = vi.fn()
      otp().addEventListener('input.bs.otpInput', onInput)
      otp().addEventListener('complete.bs.otpInput', complete)

      expect(paste(input(), 'Code 123-456, valid for 5 minutes').defaultPrevented).toBe(true)
      expect(paste(input(), '12345678').defaultPrevented).toBe(true)

      expect(input().value).toBe('12')
      expect(onInput).not.toHaveBeenCalled()
      expect(complete).not.toHaveBeenCalled()
    })

    it('should not fill the field when two runs have the code length', () => {
      new OtpInput(otp())
      const complete = vi.fn()
      otp().addEventListener('complete.bs.otpInput', complete)

      paste(input(), 'Order 771203, code 548392')

      expect(input().value).toBe('')
      expect(complete).not.toHaveBeenCalled()
    })
  })

  describe('dispose without an inner input', () => {
    it('should remove the instance and not throw', () => {
      fixtureEl.innerHTML = '<div class="otp"></div>'
      const instance = new OtpInput(otp())

      expect(() => instance.dispose()).not.toThrow()
      expect(OtpInput.getInstance(otp())).toBeNull()
    })
  })

  describe('form reset', () => {
    const reset = async (): Promise<void> => {
      fixtureEl.querySelector('form')!.reset()
      await new Promise((resolve) => setTimeout(resolve, 10))
    }

    it('should empty the slots', async () => {
      fixtureEl.innerHTML = '<form><div class="otp"><input type="text" maxlength="4" /></div></form>'
      const instance = new OtpInput(otp())
      instance.setValue('1234')

      await reset()

      expect(instance.getValue()).toBe('')
      expect(slots().map((slot) => slot.textContent)).toEqual(['', '', '', ''])
    })

    it('should not fire a change on blur after a reset with the focus in the field', async () => {
      fixtureEl.innerHTML = '<form><div class="otp"><input type="text" maxlength="4" /></div></form>'
      const instance = new OtpInput(otp())
      instance.setValue('12')
      const spy = vi.fn()
      input().addEventListener('change', spy)
      input().focus()
      await reset()
      input().blur()

      expect(input().value).toBe('')
      expect(spy).not.toHaveBeenCalled()
    })

    it('should fire the complete event again after a reset', async () => {
      fixtureEl.innerHTML = '<form><div class="otp"><input type="text" maxlength="4" /></div></form>'
      const instance = new OtpInput(otp())
      const spy = vi.fn()
      otp().addEventListener('complete.bs.otpInput', spy)
      instance.setValue('1234')
      const calls = spy.mock.calls.length

      await reset()
      instance.setValue('5678')

      expect(spy.mock.calls.length).toBe(calls + 1)
    })

    it('should ignore a prevented reset, another form and a disposed instance', async () => {
      fixtureEl.innerHTML = '<form><div class="otp"><input type="text" maxlength="4" /></div></form><form id="other"></form>'
      const instance = new OtpInput(otp())
      instance.setValue('1234')
      const spy = vi.spyOn(instance, '_render')

      fixtureEl.querySelector<HTMLFormElement>('#other')!.reset()
      await new Promise((resolve) => setTimeout(resolve, 10))
      fixtureEl.querySelector('form')!.addEventListener('reset', (event) => event.preventDefault(), { once: true })
      await reset()
      expect(spy).not.toHaveBeenCalled()

      fixtureEl.querySelector('form')!.reset()
      instance.dispose()
      await new Promise((resolve) => setTimeout(resolve, 10))
      expect(spy).not.toHaveBeenCalled()
    })
  })

  describe('without a field', () => {
    it('should ignore the methods', () => {
      fixtureEl.innerHTML = '<div class="otp"></div>'
      const instance = new OtpInput(otp())

      expect(() => {
        instance.setValue('123')
        instance.clear()
        instance.focus()
      }).not.toThrow()
      expect(instance.getValue()).toBe('')
    })
  })

  describe('Bootstrap 6 names', () => {
    it.each(['data-bs-otp', 'data-tblr-otp', 'data-bs-toggle="otp"'])('should start on %s', (attribute) => {
      fixtureEl.innerHTML = `<div class="otp" ${attribute}><input type="text" maxlength="6"></div>`
      init(fixtureEl)

      expect(OtpInput.getInstance(otp())).toBeInstanceOf(OtpInput)
    })

    it('should pass the pasted text through pasteTransformer', () => {
      fixtureEl.innerHTML = '<div class="otp"><input type="text" maxlength="6"></div>'
      const pasteTransformer = vi.fn((text: string) => text.replace(/^Order 77: /, ''))
      const instance = new OtpInput(otp(), { pasteTransformer })
      paste(fixtureEl.querySelector('input')!, 'Order 77: 123-456')

      expect(pasteTransformer).toHaveBeenCalledWith('Order 77: 123-456')
      expect(instance.getValue()).toBe('123456')
    })

    it('should have no pasteTransformer by default', () => {
      expect(OtpInput.Default.pasteTransformer).toBeNull()
    })
  })
})
