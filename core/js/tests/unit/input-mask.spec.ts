import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest'
import { clearFixture, getFixture } from '../helpers/fixture'
import InputMask from '../../src/input-mask'

describe('InputMask', () => {
  let fixtureEl: HTMLElement

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  beforeEach(() => {
    fixtureEl.innerHTML = '<input type="text" data-mask="(00) 0000-0000">'
  })

  afterEach(() => {
    clearFixture()
  })

  const input = (): HTMLInputElement => fixtureEl.querySelector('input')!

  const type = (el: HTMLInputElement, value: string, inputType = 'insertText', caret = value.length): void => {
    el.value = value
    el.setSelectionRange(caret, caret)
    el.dispatchEvent(new InputEvent('input', { inputType, bubbles: true }))
  }

  describe('NAME', () => {
    it('should return plugin name', () => {
      expect(InputMask.NAME).toBe('input-mask')
    })
  })

  describe('formatting', () => {
    it('should add literals as the user types', () => {
      const el = input()
      const instance = new InputMask(el)

      type(el, '1')
      expect(el.value).toBe('(1')

      type(el, '(12')
      type(el, '(123')
      expect(el.value).toBe('(12) 3')
      expect(instance.unmaskedValue).toBe('123')
    })

    it('should drop characters the token does not accept', () => {
      const el = input()
      new InputMask(el)

      type(el, 'a1b2')
      expect(el.value).toBe('(12')
    })

    it('should format a pasted value and cut it to the mask', () => {
      const el = input()
      const instance = new InputMask(el)

      type(el, '+48 (12) 3456-7890 1234', 'insertFromPaste')
      expect(el.value).toBe('(48) 1234-5678')
      expect(instance.unmaskedValue).toBe('4812345678')
    })

    it('should mask a value set before the component was created', () => {
      fixtureEl.innerHTML = '<input type="text" data-mask="00/00/0000" value="31122026">'
      new InputMask(input())

      expect(input().value).toBe('31/12/2026')
    })

    it('should re-apply the mask on update()', () => {
      const instance = new InputMask(input())

      input().value = '1234567890'
      instance.update()

      expect(input().value).toBe('(12) 3456-7890')
    })

    it('should keep the caret after the typed character in the middle', () => {
      const el = input()
      new InputMask(el)
      el.focus()

      type(el, '(12) 3456-7890')
      type(el, '(192) 3456-7890', 'insertText', 3)

      expect(el.value).toBe('(19) 2345-6789')
      expect(el.selectionStart).toBe(3)
    })
  })

  describe('deleting', () => {
    it('should remove the digit before a deleted literal', () => {
      const el = input()
      const instance = new InputMask(el)

      type(el, '(12) 3')
      type(el, '(12)3', 'deleteContentBackward', 4)

      expect(instance.unmaskedValue).toBe('13')
      expect(el.value).toBe('(13')
    })

    it('should clear a lazy mask when the value is emptied', () => {
      const el = input()
      new InputMask(el)

      type(el, '(1')
      type(el, '', 'deleteContentBackward', 0)

      expect(el.value).toBe('')
    })
  })

  describe('visible mask', () => {
    it('should show placeholders from the start', () => {
      fixtureEl.innerHTML = '<input type="text" data-mask="00/00" data-mask-visible="true">'
      new InputMask(input())

      expect(input().value).toBe('__/__')
    })

    it('should fill the slots and treat a bare attribute as visible', () => {
      fixtureEl.innerHTML = '<input type="text" data-mask="00/00" data-mask-visible>'
      const el = input()
      const instance = new InputMask(el)

      type(el, '1__/__')
      expect(el.value).toBe('1_/__')
      expect(instance.unmaskedValue).toBe('1')
    })

    it('should use the placeholder character from the attribute', () => {
      fixtureEl.innerHTML = '<input type="text" data-mask="00" data-mask-visible data-mask-placeholder-char="#">'
      new InputMask(input())

      expect(input().value).toBe('##')
    })
  })

  describe('tokens', () => {
    it('should support letters and any character', () => {
      fixtureEl.innerHTML = '<input type="text" data-mask="aa-**">'
      const el = input()
      new InputMask(el)

      type(el, '1ab-9z')
      expect(el.value).toBe('ab-9z')
    })

    it('should use custom tokens', () => {
      const el = input()
      new InputMask(el, { mask: 'HH', tokens: { H: /[0-9a-f]/i } })

      type(el, 'fg9')
      expect(el.value).toBe('f9')
    })

    it('should treat an escaped token as a literal', () => {
      fixtureEl.innerHTML = ''
      const el = fixtureEl.appendChild(document.createElement('input'))
      new InputMask(el, { mask: '\\000', lazy: false })

      expect(el.value).toBe('0__')
    })
  })

  describe('dynamic mask', () => {
    it('should pick the mask from the unmasked value', () => {
      const el = input()
      new InputMask(el, { mask: (value: string) => (value.startsWith('34') || value.startsWith('37') ? '0000 000000 00000' : '0000 0000 0000 0000') })

      type(el, '3782822463100005')
      expect(el.value).toBe('3782 822463 10000')
    })
  })

  describe('number type', () => {
    const number = (attributes: string): HTMLInputElement => {
      fixtureEl.innerHTML = `<input type="text" data-mask-type="number" ${attributes}>`
      new InputMask(input())

      return input()
    }

    it('should group thousands and cut the fraction to the scale', () => {
      const el = number('data-mask-thousands-separator=" "')

      type(el, '1234567.891')

      expect(el.value).toBe('1 234 567.89')
      expect(InputMask.getInstance(el)!.unmaskedValue).toBe('1234567.89')
    })

    it('should map the other separator to the radix', () => {
      const el = number('data-mask-radix="," data-mask-thousands-separator=" "')

      type(el, '1234.5')

      expect(el.value).toBe('1 234,5')
      expect(InputMask.getInstance(el)!.unmaskedValue).toBe('1234.5')
    })

    it('should keep a typed radix and the minus sign', () => {
      const el = number('')

      type(el, '-')
      expect(el.value).toBe('-')

      type(el, '-12.')
      expect(el.value).toBe('-12.')

      type(el, '.5')
      expect(el.value).toBe('0.5')
    })

    it('should support integers with a scale of 0', () => {
      const el = number('data-mask-scale="0"')

      type(el, '12.5')

      expect(el.value).toBe('125')
    })

    it('should forbid the minus sign when min is not negative', () => {
      const el = number('data-mask-min="0"')

      type(el, '-5')

      expect(el.value).toBe('5')
    })

    it('should cut the value down to max', () => {
      const el = number('data-mask-max="100"')

      type(el, '250')

      expect(el.value).toBe('100')
    })

    it('should wrap the number in a prefix and a suffix', () => {
      const el = number('data-mask-prefix="$" data-mask-suffix=" USD" data-mask-thousands-separator=","')

      type(el, '$1234.5 USD')

      expect(el.value).toBe('$1,234.5 USD')
      expect(InputMask.getInstance(el)!.unmaskedValue).toBe('1234.5')
    })

    it('should pad the fraction and raise to min on blur', () => {
      const el = number('data-mask-pad-fractional-zeros="true" data-mask-min="10"')

      type(el, '5')
      el.dispatchEvent(new Event('blur'))

      expect(el.value).toBe('10.00')
    })

    it('should remove the digit next to a deleted separator', () => {
      const el = number('data-mask-thousands-separator=" "')

      type(el, '1234')
      expect(el.value).toBe('1 234')

      type(el, '1234', 'deleteContentBackward', 1)

      expect(el.value).toBe('234')
    })

    it('should format a value set before the component was created', () => {
      fixtureEl.innerHTML = '<input type="text" data-mask-type="number" data-mask-thousands-separator=" " value="1234.5">'
      new InputMask(input())

      expect(input().value).toBe('1 234.5')
    })
  })

  describe('date type', () => {
    const date = (attributes: string): HTMLInputElement => {
      fixtureEl.innerHTML = `<input type="text" data-mask-type="date" ${attributes}>`
      new InputMask(input())

      return input()
    }

    it('should format a date with the default format', () => {
      const el = date('')

      type(el, '31122026')

      expect(el.value).toBe('31/12/2026')
      expect(InputMask.getInstance(el)!.unmaskedValue).toBe('31122026')
    })

    it('should add a zero before a digit that cannot start a day or a month', () => {
      const el = date('')

      type(el, '4')
      expect(el.value).toBe('04')

      type(el, '04/2')
      expect(el.value).toBe('04/02')
    })

    it('should pull a day and a month back into their range', () => {
      const el = date('')

      type(el, '3113')
      expect(el.value).toBe('31/12')
    })

    it('should keep the day inside the month', () => {
      const el = date('')

      type(el, '3102')
      expect(el.value).toBe('29/02')

      type(el, '31022027')
      expect(el.value).toBe('28/02/2027')
    })

    it('should follow the format', () => {
      const el = date('data-mask-format="YYYY-MM-DD HH:mm"')

      type(el, '20261231 2559')

      expect(el.value).toBe('2026-12-31 23:59')
    })

    it('should show the placeholders with data-mask-visible', () => {
      const el = date('data-mask-format="HH:mm:ss" data-mask-visible')

      expect(el.value).toBe('__:__:__')
    })

    it('should keep the caret after an inserted zero', () => {
      const el = date('')
      el.focus()

      type(el, '5')

      expect(el.value).toBe('05')
      expect(el.selectionStart).toBe(2)
    })
  })

  describe('ranges', () => {
    it('should limit each group of digits, like an IP address', () => {
      fixtureEl.innerHTML = '<input type="text" data-mask="000.000.000.000" data-mask-ranges="0-255 0-255 0-255 0-255">'
      const el = input()
      new InputMask(el)

      type(el, '192168001001')
      expect(el.value).toBe('192.168.001.001')

      type(el, '300999256.1')
      expect(el.value).toBe('030.099.092.056')
    })
  })

  describe('events', () => {
    it('should fire accept with the values', () => {
      const el = input()
      new InputMask(el)
      const spy = vi.fn()
      el.addEventListener('accept.bs.input-mask', ((event: CustomEvent) => spy(event)) as EventListener)

      type(el, '12')

      expect(spy).toHaveBeenCalledTimes(1)
      const event = spy.mock.calls[0][0] as Event & { value: string; unmaskedValue: string }
      expect(event.value).toBe('(12')
      expect(event.unmaskedValue).toBe('12')
    })

    it('should fire complete once when every slot is filled', () => {
      const el = input()
      const instance = new InputMask(el)
      const spy = vi.fn()
      el.addEventListener('complete.bs.input-mask', spy)

      type(el, '(12) 3456-789')
      expect(spy).not.toHaveBeenCalled()
      expect(instance.isComplete).toBe(false)

      type(el, '(12) 3456-7890')
      expect(spy).toHaveBeenCalledTimes(1)
      expect(instance.isComplete).toBe(true)
    })
  })

  describe('constructor', () => {
    it('should let the config object win over the attributes', () => {
      const el = input()
      new InputMask(el, { mask: '0000' })

      type(el, '12345')
      expect(el.value).toBe('1234')
    })

    it('should stay inert without a mask', () => {
      fixtureEl.innerHTML = '<input type="text" data-mask>'
      const instance = new InputMask(input())

      type(input(), 'abc')
      expect(input().value).toBe('abc')
      expect(instance.mask).toBeNull()
    })

    it('should warn and stay inert for an IMask object mask without IMask', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
      fixtureEl.innerHTML = '<input type="text">'
      new InputMask(input(), { mask: Number as unknown as string })

      expect(warn).toHaveBeenCalled()
      warn.mockRestore()
    })
  })

  describe('legacy IMask fallback', () => {
    afterEach(() => {
      delete window.IMask
    })

    it('should hand an object mask to IMask when it is loaded', () => {
      const plugin = vi.fn(function (this: Record<string, unknown>) {
        this.updateValue = vi.fn()
        this.destroy = vi.fn()
      })
      window.IMask = plugin as unknown as Window['IMask']
      fixtureEl.innerHTML = '<input type="text">'

      const instance = new InputMask(input(), { mask: Number as unknown as string })

      expect(plugin).toHaveBeenCalledTimes(1)
      expect(instance.mask).toBe(plugin.mock.instances[0])
    })

    const loadIMask = (): ReturnType<typeof vi.fn> => {
      const plugin = vi.fn(function (this: Record<string, unknown>) {
        this.updateValue = vi.fn()
        this.destroy = vi.fn()
      })
      window.IMask = plugin as unknown as Window['IMask']

      return plugin
    }

    it('should hand a pattern and its options to IMask when it is loaded', () => {
      const plugin = loadIMask()
      const instance = new InputMask(input(), { mask: '00[0]', overwrite: true })

      expect(plugin).toHaveBeenCalledTimes(1)
      expect(plugin.mock.calls[0][1]).toMatchObject({ mask: '00[0]', overwrite: true })
      expect(instance.mask).toBe(plugin.mock.instances[0])
    })

    it('should pass the value, updates and dispose on to IMask', () => {
      const plugin = loadIMask()
      const instance = new InputMask(input(), { mask: '00[0]' })
      const imask = plugin.mock.instances[0] as Record<string, unknown>
      Object.assign(imask, { value: '12-3', unmaskedValue: '123' })

      expect(instance.value).toBe('12-3')
      expect(instance.unmaskedValue).toBe('123')

      instance.unmaskedValue = '456'
      expect(imask.unmaskedValue).toBe('456')

      instance.update()
      expect(imask.updateValue).toHaveBeenCalledOnce()

      instance.dispose()
      expect(imask.destroy).toHaveBeenCalledOnce()
    })

    it('should stay native with a type, ranges or tokens when IMask is loaded', () => {
      const plugin = loadIMask()

      fixtureEl.innerHTML = ['<input type="text" data-mask="00/00" data-mask-type="pattern">', '<input type="text" data-mask-type="date">', '<input type="text" data-mask-type="number">', '<input type="text" data-mask="000.000" data-mask-ranges="0-255 0-255">', '<input type="text">'].join('')

      const inputs = [...fixtureEl.querySelectorAll('input')]
      const instances = inputs.map((el, i) => new InputMask(el, i === 4 ? { mask: 'HH', tokens: { H: /[0-9a-f]/i } } : {}))

      expect(plugin).not.toHaveBeenCalled()
      instances.forEach((instance) => expect(instance.mask).toBe(instance))

      type(inputs[0], '1234')
      expect(inputs[0].value).toBe('12/34')
    })
  })

  describe('edge cases', () => {
    const number = (attributes: string): HTMLInputElement => {
      fixtureEl.innerHTML = `<input type="text" data-mask-type="number" ${attributes}>`
      return input()
    }

    it('should not read the digits and the radix of a suffix as input', () => {
      const area = number('data-mask-suffix=" m2" data-mask-scale="0"')
      const instance = new InputMask(area)

      type(area, '1')
      type(area, '12 m2', 'insertText', 2)
      type(area, '123 m2', 'insertText', 3)
      expect(area.value).toBe('123 m2')
      expect(instance.unmaskedValue).toBe('123')

      const price = number('data-mask-suffix=" kr."')
      new InputMask(price)

      type(price, '1')
      type(price, '12 kr.', 'insertText', 2)
      expect(price.value).toBe('12 kr.')
    })

    it('should keep the caret inside the number when the user types after the suffix', () => {
      const el = number('data-mask-suffix=" m2" data-mask-scale="0"')
      new InputMask(el)
      el.focus()

      type(el, '12')
      type(el, '12 m23')
      expect(el.value).toBe('123 m2')
      expect(el.selectionStart).toBe(3)
    })

    it('should set a number from its canonical form with unmaskedValue', () => {
      const el = number('data-mask-suffix=" zł" data-mask-radix="," data-mask-thousands-separator="." data-mask-pad-fractional-zeros="true"')
      const instance = new InputMask(el)

      instance.unmaskedValue = '1234.5'
      expect(el.value).toBe('1.234,50 zł')
      expect(instance.unmaskedValue).toBe('1234.50')
    })

    it('should set a pattern from unmaskedValue', () => {
      const el = input()
      const instance = new InputMask(el)

      instance.unmaskedValue = '1234567890'
      expect(el.value).toBe('(12) 3456-7890')
      expect(instance.isComplete).toBe(true)
    })

    it('should clear a lone minus sign on blur', () => {
      const el = number('')
      const instance = new InputMask(el)

      type(el, '-')
      expect(el.value).toBe('-')

      el.dispatchEvent(new FocusEvent('blur'))
      expect(el.value).toBe('')
      expect(instance.unmaskedValue).toBe('')
    })

    it('should accept the placeholder character when the mask is not visible', () => {
      fixtureEl.innerHTML = '<input type="text" data-mask="*****">'
      const el = input()
      new InputMask(el)

      type(el, 'a_b_c')
      expect(el.value).toBe('a_b_c')
    })

    it('should not throw on an input type without a selection', () => {
      fixtureEl.innerHTML = '<input type="email" data-mask="aaa">'
      const el = input()
      new InputMask(el)
      el.focus()
      el.value = 'ab1c'

      expect(() => el.dispatchEvent(new InputEvent('input', { inputType: 'insertText', bubbles: true }))).not.toThrow()
      expect(el.value).toBe('abc')
    })

    it('should leave the value alone on update() without a mask', () => {
      fixtureEl.innerHTML = '<input type="text" data-mask value="abc">'
      const instance = new InputMask(input())

      instance.update()
      expect(input().value).toBe('abc')
    })
  })

  describe('editing a mask with segments', () => {
    const date = (): HTMLInputElement => {
      fixtureEl.innerHTML = '<input type="text" data-mask-type="date" value="15/06/2024">'
      return input()
    }

    it('should turn a deleted digit into a zero and keep the other parts', () => {
      const el = date()
      new InputMask(el)
      el.focus()

      type(el, '1/06/2024', 'deleteContentForward', 1)
      expect(el.value).toBe('10/06/2024')
      expect(el.selectionStart).toBe(1)
    })

    it('should overwrite the next digit instead of moving the rest', () => {
      const el = date()
      new InputMask(el)
      el.focus()

      type(el, '1/06/2024', 'deleteContentForward', 1)
      type(el, '120/06/2024', 'insertText', 2)
      expect(el.value).toBe('12/06/2024')

      type(el, '129/06/2024', 'insertText', 3)
      expect(el.value).toBe('12/09/2024')
    })

    it('should only move the caret when a literal is deleted', () => {
      const el = date()
      new InputMask(el)
      el.focus()

      type(el, '1506/2024', 'deleteContentBackward', 2)
      expect(el.value).toBe('15/06/2024')
      expect(el.selectionStart).toBe(2)
    })

    it('should still delete from the end', () => {
      const el = date()
      new InputMask(el)

      type(el, '15/06/202', 'deleteContentBackward')
      expect(el.value).toBe('15/06/202')
    })
  })

  describe('literal digits', () => {
    it('should take a typed digit as input when it equals a literal of the prefix', () => {
      fixtureEl.innerHTML = '<input type="text" data-mask="+48 000 000 000">'
      const el = input()
      const instance = new InputMask(el)

      type(el, '4')
      expect(el.value).toBe('+48 4')

      type(el, '+48 48')
      expect(el.value).toBe('+48 48')
      expect(instance.unmaskedValue).toBe('48')
    })

    it('should not read the prefix as input when the user types before it', () => {
      fixtureEl.innerHTML = '<input type="text" data-mask="+48 000 000 000" data-mask-visible="true">'
      const el = input()
      const instance = new InputMask(el)

      type(el, '4+48 ___ ___ ___', 'insertText', 1)
      expect(el.value).toBe('+48 4__ ___ ___')

      type(el, '8+48 4__ ___ ___', 'insertText', 1)
      expect(el.value).toBe('+48 84_ ___ ___')
      expect(instance.unmaskedValue).toBe('84')
    })

    it('should replace a selected value with a digit that equals a literal', () => {
      fixtureEl.innerHTML = '<input type="text" data-mask="+48 000 000 000" data-mask-visible="true">'
      const el = input()
      const instance = new InputMask(el)

      type(el, '8')
      expect(el.value).toBe('+48 8__ ___ ___')
      expect(instance.unmaskedValue).toBe('8')
    })

    it('should still drop the prefix of a pasted value', () => {
      fixtureEl.innerHTML = '<input type="text" data-mask="+48 000 000 000">'
      const el = input()
      const instance = new InputMask(el)

      type(el, '+48 600 100 200', 'insertFromPaste')
      expect(instance.unmaskedValue).toBe('600100200')
    })
  })

  describe('more cases', () => {
    const make = (html: string, config?: Record<string, unknown>): [HTMLInputElement, InputMask] => {
      fixtureEl.innerHTML = html

      return [input(), new InputMask(input(), config)]
    }

    const blur = (el: HTMLInputElement): void => {
      el.dispatchEvent(new FocusEvent('blur'))
    }

    describe('events fired from code', () => {
      it('should not throw on an input event without an inputType', () => {
        const [el] = make('<input type="text" data-mask="00/00" value="12/34">')

        expect(() => el.dispatchEvent(new Event('input', { bubbles: true }))).not.toThrow()
        expect(el.value).toBe('12/34')

        const [number] = make('<input type="text" data-mask-type="number" value="12">')

        expect(() => number.dispatchEvent(new Event('input', { bubbles: true }))).not.toThrow()
        expect(number.value).toBe('12')
      })

      it('should mask a value filled in by a plain input event', () => {
        const [el, instance] = make('<input type="text" data-mask="00/00">')

        el.value = '1234'
        el.dispatchEvent(new Event('input', { bubbles: true }))

        expect(el.value).toBe('12/34')
        expect(instance.unmaskedValue).toBe('1234')
      })

      it('should wait for the end of a composition', () => {
        const [el, instance] = make('<input type="text" data-mask="00/00">')
        const accept = vi.fn()
        el.addEventListener('accept.bs.input-mask', accept)

        el.value = '1234'
        el.dispatchEvent(new InputEvent('input', { inputType: 'insertCompositionText', isComposing: true, bubbles: true }))
        expect(el.value).toBe('1234')

        el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }))
        expect(el.value).toBe('12/34')
        expect(instance.unmaskedValue).toBe('1234')

        el.dispatchEvent(new InputEvent('input', { inputType: 'insertCompositionText', bubbles: true }))
        expect(accept).toHaveBeenCalledTimes(1)
      })

      it('should fire accept only when the value changes', () => {
        const [el] = make('<input type="text" data-mask="00/00">')
        const accept = vi.fn()
        el.addEventListener('accept.bs.input-mask', accept)

        type(el, '12')
        type(el, '12a')
        type(el, '12/')

        expect(accept).toHaveBeenCalledTimes(1)
      })

      it('should fire complete again after the mask was emptied', () => {
        const [el, instance] = make('<input type="text" data-mask="00/00" data-mask-visible>')
        const complete = vi.fn()
        el.addEventListener('complete.bs.input-mask', complete)

        type(el, '1234')
        expect(instance.isComplete).toBe(true)

        type(el, '', 'deleteContentBackward')
        expect(el.value).toBe('__/__')
        expect(instance.isComplete).toBe(false)

        type(el, '5678')
        expect(complete).toHaveBeenCalledTimes(2)
      })
    })

    describe('pattern', () => {
      it('should remove the digit after a literal on forward delete', () => {
        const [el, instance] = make('<input type="text" data-mask="(00) 0000" value="(12) 34">')
        el.focus()

        type(el, '(12 34', 'deleteContentForward', 3)

        expect(el.value).toBe('(12) 4')
        expect(instance.unmaskedValue).toBe('124')
        expect(el.selectionStart).toBe(3)
      })

      it('should change nothing on backspace at the start', () => {
        const [el] = make('<input type="text" data-mask="00/00" value="12/34">')
        el.focus()

        type(el, '12/34', 'deleteContentBackward', 0)

        expect(el.value).toBe('12/34')
      })

      it('should move the caret to the next slot of a visible mask', () => {
        const [el] = make('<input type="text" data-mask="(00) 0000" data-mask-visible>')
        el.focus()

        type(el, '1(__) ____', 'insertText', 1)
        expect(el.value).toBe('(1_) ____')
        expect(el.selectionStart).toBe(2)

        type(el, '(12_) ____', 'insertText', 3)
        expect(el.value).toBe('(12) ____')
        expect(el.selectionStart).toBe(3)

        type(el, '(123) ____', 'insertText', 4)
        expect(el.value).toBe('(12) 3___')
        expect(el.selectionStart).toBe(6)
      })

      it('should stay lazy with data-mask-visible="false"', () => {
        const [el] = make('<input type="text" data-mask="00/00" data-mask-visible="false">')

        expect(el.value).toBe('')
      })

      it('should let a custom token replace a default one', () => {
        const [el] = make('<input type="text" data-mask="0000">', { tokens: { '0': /[01]/ } })

        type(el, '1021')

        expect(el.value).toBe('101')
      })

      it('should accept letters outside ASCII', () => {
        const [el] = make('<input type="text" data-mask="aaa-00">')

        type(el, 'żół12')

        expect(el.value).toBe('żół-12')
      })

      it('should read a backslash at the end of the mask as a literal', () => {
        const [el] = make('<input type="text">', { mask: '00\\' })

        type(el, '123')

        expect(el.value).toBe('12')
      })

      it('should follow a dynamic mask in isComplete', () => {
        const [el, instance] = make('<input type="text">', {
          mask: (value: string) => (value.startsWith('3') ? '0000 000000 00000' : '0000 0000 0000 0000'),
        })

        type(el, '4111111111111111')
        expect(el.value).toBe('4111 1111 1111 1111')
        expect(instance.isComplete).toBe(true)

        type(el, '378282246310005')
        expect(el.value).toBe('3782 822463 10005')
        expect(instance.isComplete).toBe(true)

        type(el, '37828224631000')
        expect(instance.isComplete).toBe(false)
      })
    })

    describe('unmaskedValue', () => {
      it('should set and clear a date', () => {
        const [el, instance] = make('<input type="text" data-mask-type="date">')

        instance.unmaskedValue = '31122026'
        expect(el.value).toBe('31/12/2026')
        expect(instance.unmaskedValue).toBe('31122026')
        expect(instance.isComplete).toBe(true)

        instance.unmaskedValue = ''
        expect(el.value).toBe('')
        expect(instance.isComplete).toBe(false)
      })

      it('should drop the characters the mask does not accept', () => {
        const [el, instance] = make('<input type="text" data-mask="00/00">')

        instance.unmaskedValue = 'ab12'

        expect(el.value).toBe('12')
        expect(instance.unmaskedValue).toBe('12')
      })

      it('should not use up digits for the literal digits of the mask', () => {
        const [el, instance] = make('<input type="text" data-mask="+48 000 000 000">')

        instance.unmaskedValue = '481234567'

        expect(el.value).toBe('+48 481 234 567')
        expect(instance.unmaskedValue).toBe('481234567')
      })

      it('should take a number and show it with the radix of the field', () => {
        const [el, instance] = make('<input type="text" data-mask-type="number" data-mask-radix="," data-mask-thousands-separator=".">')

        instance.unmaskedValue = 1234.5 as unknown as string
        expect(el.value).toBe('1.234,5')
        expect(instance.unmaskedValue).toBe('1234.5')

        instance.unmaskedValue = ''
        expect(el.value).toBe('')
      })

      it('should be empty and incomplete without a mask', () => {
        const [, instance] = make('<input type="text">')

        expect(instance.mask).toBeNull()
        expect(instance.unmaskedValue).toBe('')
        expect(instance.isComplete).toBe(false)
      })
    })

    describe('number', () => {
      it('should let the user type towards a negative max', () => {
        const [el] = make('<input type="text" data-mask-type="number" data-mask-min="-100" data-mask-max="-10" data-mask-scale="0">')

        type(el, '-5')
        expect(el.value).toBe('-5')

        type(el, '-50')
        expect(el.value).toBe('-50')

        type(el, '-500')
        expect(el.value).toBe('-100')
      })

      it('should lower the value to a negative max on blur', () => {
        const [el] = make('<input type="text" data-mask-type="number" data-mask-min="-100" data-mask-max="-10" data-mask-scale="0">')

        type(el, '-5')
        blur(el)

        expect(el.value).toBe('-10')
      })

      it('should raise the value to a negative min as the user types', () => {
        const [el] = make('<input type="text" data-mask-type="number" data-mask-min="-10">')

        type(el, '-50')

        expect(el.value).toBe('-10')
      })

      it('should drop the sign of a zero on blur', () => {
        const [el, instance] = make('<input type="text" data-mask-type="number">')

        type(el, '-0')
        blur(el)
        expect(el.value).toBe('0')
        expect(instance.unmaskedValue).toBe('0')

        const [padded] = make('<input type="text" data-mask-type="number" data-mask-pad-fractional-zeros>')

        type(padded, '-0.0')
        blur(padded)
        expect(padded.value).toBe('0.00')
      })

      it('should keep the sign of a negative fraction on blur', () => {
        const [el] = make('<input type="text" data-mask-type="number">')

        type(el, '-0.5')
        blur(el)

        expect(el.value).toBe('-0.5')
      })

      it('should read the boolean attribute with and without a value', () => {
        const [el] = make('<input type="text" data-mask-type="number" data-mask-pad-fractional-zeros data-mask-prefix="$" data-mask-thousands-separator=",">')

        type(el, '1234.5')
        expect(el.value).toBe('$1,234.5')

        blur(el)
        expect(el.value).toBe('$1,234.50')

        const [off] = make('<input type="text" data-mask-type="number" data-mask-pad-fractional-zeros="false">')

        type(off, '1.5')
        blur(off)
        expect(off.value).toBe('1.5')
      })

      it('should keep the caret after the typed digit when a separator is added', () => {
        const [el] = make('<input type="text" data-mask-type="number" data-mask-thousands-separator="," value="1234">')
        el.focus()

        type(el, '15,234', 'insertText', 2)
        expect(el.value).toBe('15,234')
        expect(el.selectionStart).toBe(2)

        type(el, '159,234', 'insertText', 3)
        type(el, '1597,234', 'insertText', 4)
        expect(el.value).toBe('1,597,234')
        expect(el.selectionStart).toBe(5)
      })

      it('should keep the caret when a digit is deleted and a separator goes away', () => {
        const [el] = make('<input type="text" data-mask-type="number" data-mask-thousands-separator="," value="1234567">')
        el.focus()

        type(el, '1,34,567', 'deleteContentBackward', 2)

        expect(el.value).toBe('134,567')
        expect(el.selectionStart).toBe(1)
      })

      it('should remove the digit after a separator on forward delete', () => {
        const [el] = make('<input type="text" data-mask-type="number" data-mask-thousands-separator=" " value="1234">')
        el.focus()

        type(el, '1234', 'deleteContentForward', 1)

        expect(el.value).toBe('134')
        expect(el.selectionStart).toBe(1)
      })

      it('should read a pasted number with a comma radix and dots between thousands', () => {
        const [el, instance] = make('<input type="text" data-mask-type="number" data-mask-radix="," data-mask-thousands-separator=".">')

        type(el, '1.234.567,89', 'insertFromPaste')

        expect(el.value).toBe('1.234.567,89')
        expect(instance.unmaskedValue).toBe('1234567.89')
      })

      it('should clean up zeros, extra separators and stray characters', () => {
        const [el, instance] = make('<input type="text" data-mask-type="number">')

        type(el, 'abc')
        expect(el.value).toBe('')
        expect(instance.unmaskedValue).toBe('')

        type(el, '007')
        expect(el.value).toBe('7')

        type(el, '.5')
        expect(el.value).toBe('0.5')

        type(el, '1.999')
        expect(el.value).toBe('1.99')

        type(el, '1.2.3')
        expect(el.value).toBe('1.23')

        type(el, '1-2')
        expect(el.value).toBe('12')
      })

      it('should read a comma as digit grouping when the text also has the radix', () => {
        const [el, instance] = make('<input type="text" data-mask-type="number">')
        el.focus()

        type(el, '1,234.56')
        expect(el.value).toBe('1234.56')
        expect(instance.unmaskedValue).toBe('1234.56')

        type(el, '1,234,567')
        expect(el.value).toBe('1234567')

        type(el, '1,5')
        expect(el.value).toBe('1.5')

        const [comma] = make('<input type="text" data-mask-type="number" data-mask-radix=",">')
        comma.focus()

        type(comma, '1.234,56')
        expect(comma.value).toBe('1234,56')
      })

      it('should start a fraction when the first key is the radix', () => {
        for (const key of ['.', ',']) {
          const [el, instance] = make('<input type="text" data-mask-type="number">')
          el.focus()

          type(el, key)
          expect(el.value).toBe('0.')
          expect(el.selectionStart).toBe(2)

          type(el, '0.5')
          expect(el.value).toBe('0.5')
          expect(instance.unmaskedValue).toBe('0.5')
        }

        const [negative] = make('<input type="text" data-mask-type="number" data-mask-prefix="$" data-mask-radix=",">')
        negative.focus()

        type(negative, '-')
        type(negative, '-,')
        expect(negative.value).toBe('-$0,')
        expect(negative.selectionStart).toBe(4)
      })

      it('should put the minus sign before the prefix', () => {
        const [el, instance] = make('<input type="text" data-mask-type="number" data-mask-prefix="$">')

        type(el, '-5')
        expect(el.value).toBe('-$5')
        expect(instance.unmaskedValue).toBe('-5')

        type(el, '-$56')
        expect(el.value).toBe('-$56')
      })

      it('should read a value with a prefix and separators set before the component was created', () => {
        const [el, instance] = make('<input type="text" data-mask-type="number" data-mask-prefix="$" data-mask-thousands-separator="," value="$1,234.50">')

        expect(el.value).toBe('$1,234.50')
        expect(instance.unmaskedValue).toBe('1234.50')
      })

      it('should not read what is left of a suffix as input when a part of it is deleted', () => {
        const [el, instance] = make('<input type="text" data-mask-type="number" data-mask-suffix=" m2" data-mask-scale="0" value="12">')
        el.focus()
        expect(el.value).toBe('12 m2')

        type(el, '12 2', 'deleteContentForward', 3)
        expect(el.value).toBe('12 m2')
        expect(instance.unmaskedValue).toBe('12')

        type(el, '12 m', 'deleteContentBackward', 4)
        expect(el.value).toBe('1 m2')
        expect(el.selectionStart).toBe(1)
      })

      it('should not read what is left of a prefix as input when a part of it is deleted', () => {
        const [el, instance] = make('<input type="text" data-mask-type="number" data-mask-prefix="No. 1/" data-mask-scale="0" value="25">')
        el.focus()
        expect(el.value).toBe('No. 1/25')

        type(el, 'No. 125', 'deleteContentBackward', 5)

        expect(el.value).toBe('No. 1/25')
        expect(instance.unmaskedValue).toBe('25')
      })

      it('should still delete a digit that equals a character of the suffix', () => {
        const [el] = make('<input type="text" data-mask-type="number" data-mask-suffix="2x" data-mask-scale="0" value="12">')
        el.focus()
        expect(el.value).toBe('122x')

        type(el, '12x', 'deleteContentBackward', 1)

        expect(el.value).toBe('12x')
      })

      it('should re-read the value on update()', () => {
        const [el, instance] = make('<input type="text" data-mask-type="number" data-mask-thousands-separator=" ">')

        el.value = '98765.4'
        instance.update()

        expect(el.value).toBe('98 765.4')
        expect(instance.unmaskedValue).toBe('98765.4')
        expect(instance.mask).toBe(instance)
      })

      it('should set a decimal inputmode unless the input has one', () => {
        const [el] = make('<input type="text" data-mask-type="number" data-mask-min="0" data-mask-scale="0">')

        type(el, '-12.7')
        expect(el.value).toBe('127')
        expect(el.inputMode).toBe('decimal')

        const [numeric] = make('<input type="text" inputmode="numeric" data-mask-type="number">')

        expect(numeric.inputMode).toBe('numeric')
      })

      it('should stop formatting on blur after dispose', () => {
        const [el, instance] = make('<input type="text" data-mask-type="number">')

        instance.dispose()
        el.value = '-'
        blur(el)

        expect(el.value).toBe('-')
      })
    })

    describe('date', () => {
      it('should know the leap years', () => {
        const [el] = make('<input type="text" data-mask-type="date">')

        type(el, '29022023')
        expect(el.value).toBe('28/02/2023')

        type(el, '29022024')
        expect(el.value).toBe('29/02/2024')

        type(el, '29021900')
        expect(el.value).toBe('28/02/1900')

        type(el, '29022000')
        expect(el.value).toBe('29/02/2000')
      })

      it('should allow 29 February until the year is known', () => {
        const [el] = make('<input type="text" data-mask-type="date">')

        type(el, '2902')
        expect(el.value).toBe('29/02')

        type(el, '3104')
        expect(el.value).toBe('30/04')
      })

      it('should fit the day to the month when the year comes first', () => {
        const [el] = make('<input type="text" data-mask-type="date" data-mask-format="YYYY-MM-DD">')

        type(el, '20240230')
        expect(el.value).toBe('2024-02-29')

        type(el, '20230230')
        expect(el.value).toBe('2023-02-28')

        type(el, '00001301')
        expect(el.value).toBe('0001-12-01')
      })

      it('should keep a time in range', () => {
        const [el] = make('<input type="text" data-mask-type="date" data-mask-format="HH:mm:ss">')

        type(el, '25')
        expect(el.value).toBe('23')

        type(el, '7')
        expect(el.value).toBe('07')

        type(el, '235959')
        expect(el.value).toBe('23:59:59')

        type(el, '000000')
        expect(el.value).toBe('00:00:00')
      })

      it('should start over when the whole value is replaced or deleted', () => {
        const [el, instance] = make('<input type="text" data-mask-type="date" value="15/06/2024">')
        el.focus()

        type(el, '3')
        expect(el.value).toBe('3')
        expect(instance.unmaskedValue).toBe('3')
        expect(instance.isComplete).toBe(false)

        type(el, '', 'deleteContentBackward')
        expect(el.value).toBe('')
      })

      it('should overwrite the digits under a value pasted in the middle', () => {
        const [el] = make('<input type="text" data-mask-type="date" value="15/06/2024">')
        el.focus()

        type(el, '15/1206/2024', 'insertFromPaste', 5)

        expect(el.value).toBe('15/12/2024')
      })

      it('should take ranges from the config and leave the other groups free', () => {
        const [el] = make('<input type="text">', { mask: '00:00', ranges: [[0, 23]] })

        type(el, '9999')

        expect(el.value).toBe('09:99')
      })
    })
  })

  describe('public API', () => {
    it('should remove the listeners and the instance on dispose', () => {
      const el = input()
      const instance = new InputMask(el)

      instance.dispose()
      type(el, 'abc')

      expect(el.value).toBe('abc')
      expect(InputMask.getInstance(el)).toBeNull()
    })

    it('should answer the IMask member names', () => {
      const instance = new InputMask(input())

      expect(instance.mask).toBe(instance)

      input().value = '1234567890'
      instance.updateValue()
      expect(instance.value).toBe('(12) 3456-7890')
      expect(instance.unmaskedValue).toBe('1234567890')

      instance.destroy()
      expect(InputMask.getInstance(input())).toBeNull()
    })
  })

  describe('getOrCreateInstance', () => {
    it('should reuse the instance', () => {
      const first = InputMask.getOrCreateInstance(input())
      const second = InputMask.getOrCreateInstance(input())

      expect(second).toBe(first)
    })
  })

  describe('form reset', () => {
    const reset = async (): Promise<void> => {
      fixtureEl.querySelector('form')!.reset()
      await new Promise((resolve) => setTimeout(resolve, 10))
    }

    it('should clear the unmasked value', async () => {
      fixtureEl.innerHTML = '<form><input type="text" data-mask="(00) 0000"></form>'
      const instance = new InputMask(input())
      type(input(), '123456')
      expect(instance.isComplete).toBe(true)

      await reset()

      expect(input().value).toBe('')
      expect(instance.unmaskedValue).toBe('')
      expect(instance.isComplete).toBe(false)
    })

    it('should mask the initial value again', async () => {
      fixtureEl.innerHTML = '<form><input type="text" data-mask="00/00/0000" value="31122026"></form>'
      const instance = new InputMask(input())
      type(input(), '01012020')

      await reset()

      expect(input().value).toBe('31/12/2026')
      expect(instance.unmaskedValue).toBe('31122026')
    })
  })

  describe('edge cases', () => {
    it('should accept every character of a token with the g flag', () => {
      const el = input()
      new InputMask(el, { mask: 'hhhh', tokens: { h: /[0-9a-f]/g } })
      type(el, 'abcd')

      expect(el.value).toBe('abcd')
    })

    it('should announce a number corrected on blur', () => {
      fixtureEl.innerHTML = '<input type="text">'
      const el = input()
      const instance = new InputMask(el, { type: 'number', min: 10 })
      type(el, '5')
      const seen: string[] = []
      for (const name of ['input', 'change', 'accept.bs.input-mask']) {
        el.addEventListener(name, () => seen.push(`${name}:${el.value}`))
      }

      el.dispatchEvent(new Event('blur'))
      expect(seen).toEqual(['input:10', 'change:10', 'accept.bs.input-mask:10'])
      expect(instance.unmaskedValue).toBe('10')

      el.dispatchEvent(new Event('blur'))
      expect(seen).toHaveLength(3)
    })
  })
})
