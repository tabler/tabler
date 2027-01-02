import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import { dispose, init } from '../../src/init'
import Dropdown from '../../src/bootstrap/dropdown'
import Modal from '../../src/bootstrap/modal'
import Offcanvas from '../../src/bootstrap/offcanvas'
import Popover from '../../src/bootstrap/popover'
import Tooltip from '../../src/bootstrap/tooltip'
import Clipboard from '../../src/clipboard'
import Combobox from '../../src/combobox'
import InputMask from '../../src/input-mask'
import NumberInput from '../../src/number-input'
import PhoneInput from '../../src/phone-input'
import '../../src/otp-input'
import '../../src/tooltip'
import { clearFixture, getFixture } from '../helpers/fixture'

// How the plugins behave when markup is started again, saved, changed or disposed
describe('plugin lifecycle', () => {
  let fixtureEl: HTMLElement

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  afterEach(() => {
    dispose(document)
    vi.restoreAllMocks()
    clearFixture()
  })

  const find = <T extends HTMLElement = HTMLElement>(selector: string): T => fixtureEl.querySelector<T>(selector)!
  const observed = (): Promise<void> => new Promise((resolve) => setTimeout(resolve))

  describe('two plugins on one element', () => {
    it('registers both, starts each once and disposes both', async () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {})
      fixtureEl.innerHTML = '<input id="field" data-bs-toggle="tooltip" title="Tip" data-mask="00/00">'
      const field = find('#field')
      const mask = InputMask.getOrCreateInstance(field)
      init(fixtureEl)
      const tooltip = Tooltip.getInstance(field) as Tooltip
      init(fixtureEl)
      init(fixtureEl)

      expect(tooltip).not.toBeNull()
      expect(Tooltip.getInstance(field)).toBe(tooltip)
      expect(InputMask.getInstance(field)).toBe(mask)

      await tooltip.show()
      expect(document.querySelectorAll('.tooltip')).toHaveLength(1)

      dispose(fixtureEl)
      expect(Tooltip.getInstance(field)).toBeNull()
      expect(InputMask.getInstance(field)).toBeNull()
      expect(document.querySelector('.tooltip')).toBeNull()
      expect(error).not.toHaveBeenCalled()
    })
  })

  describe('HTML saved while the plugins were running', () => {
    // The live instances are gone, as after a page change
    const restore = (): void => {
      const { innerHTML } = fixtureEl
      dispose(fixtureEl)
      fixtureEl.innerHTML = innerHTML
      init(fixtureEl)
    }

    it('does not add a second pair of number input buttons', () => {
      fixtureEl.innerHTML = '<input id="field" class="form-control" value="1" data-bs-toggle="number-input">'
      init(fixtureEl)
      restore()

      expect(fixtureEl.querySelectorAll('.number-input')).toHaveLength(1)
      expect(fixtureEl.querySelectorAll('button')).toHaveLength(2)
      find('[data-bs-number-input-action="increment"]').click()
      expect(find<HTMLInputElement>('#field').value).toBe('2')

      NumberInput.getInstance(find('#field'))!.dispose()
      expect(find('#field').parentElement).toBe(fixtureEl)
    })

    it.each([null, 'body'])('does not add a second combobox toggle (container: %s)', (container) => {
      const attribute = container ? `data-bs-container="${container}"` : ''
      fixtureEl.innerHTML = `<select id="field" class="form-select" data-bs-toggle="combobox" ${attribute}><option value="a">A</option><option value="b">B</option></select>`
      init(fixtureEl)
      restore()

      expect(fixtureEl.querySelectorAll('.combobox-toggle')).toHaveLength(1)
      expect(document.querySelectorAll('.combobox-menu')).toHaveLength(1)
      expect(find('.combobox-toggle').classList.contains('combobox-native')).toBe(false)

      find('.combobox-toggle').click()
      document.querySelector<HTMLElement>('.combobox-menu [data-bs-value="b"]')!.click()
      expect(find<HTMLSelectElement>('#field').value).toBe('b')
    })

    it('replaces a saved combobox menu that was moved to <body>', () => {
      fixtureEl.innerHTML = '<select id="field" data-bs-toggle="combobox" data-bs-container="body"><option value="a">A</option></select>'
      init(fixtureEl)
      const { innerHTML } = fixtureEl
      const menu = document.querySelector('.combobox-menu')!.outerHTML
      dispose(fixtureEl)
      fixtureEl.innerHTML = innerHTML
      document.body.insertAdjacentHTML('beforeend', menu)
      init(fixtureEl)

      expect(document.querySelectorAll('.combobox-menu')).toHaveLength(1)
    })

    it('replaces the saved controls of a clearable combobox', () => {
      fixtureEl.innerHTML = '<select data-bs-toggle="combobox" data-bs-clearable="true"><option value="a">A</option></select>'
      init(fixtureEl)
      restore()

      expect(fixtureEl.querySelectorAll('.combobox-control')).toHaveLength(1)
      expect(fixtureEl.querySelectorAll('.combobox-toggle')).toHaveLength(1)
      expect(fixtureEl.querySelectorAll('.combobox-menu')).toHaveLength(1)
    })

    it('leaves the menu of a running combobox alone', () => {
      fixtureEl.innerHTML = '<div id="live"><select data-bs-toggle="combobox" data-bs-container="body"><option value="a">A</option></select></div><div id="copy"></div>'
      init(fixtureEl)
      find('#copy').innerHTML = find('#live').innerHTML
      init(find('#copy'))

      expect(document.querySelectorAll('.combobox-menu')).toHaveLength(2)
      const live = Combobox.getInstance(find('#live select')) as Combobox
      expect(live._menu.isConnected).toBe(true)
    })

    it('does not send the value of a button combobox twice', () => {
      fixtureEl.innerHTML = '<form><button type="button" data-bs-toggle="combobox" data-bs-name="color"><span class="combobox-value"></span></button><div class="dropdown-menu"><button type="button" class="dropdown-item selected" data-bs-value="red">Red</button></div></form>'
      init(fixtureEl)
      restore()

      expect(new FormData(find<HTMLFormElement>('form')).getAll('color')).toEqual(['red'])
    })

    it('does not add a second country picker and keeps the chosen country', () => {
      fixtureEl.innerHTML = '<input id="field" type="tel" class="form-control" data-bs-toggle="phone-input" data-bs-hidden-input="phone">'
      init(fixtureEl)
      ;(PhoneInput.getInstance(find('#field')) as PhoneInput).setCountry('pl')
      restore()

      expect(fixtureEl.querySelectorAll('.phone-input')).toHaveLength(1)
      expect(fixtureEl.querySelectorAll('.combobox-toggle')).toHaveLength(1)
      expect(fixtureEl.querySelectorAll('input[name="phone"]')).toHaveLength(1)
      expect((PhoneInput.getInstance(find('#field')) as PhoneInput).getCountry()).toBe('pl')
    })

    it('does not draw the slots of a code field twice', () => {
      fixtureEl.innerHTML = '<div data-bs-toggle="otp"><input maxlength="4"></div>'
      init(fixtureEl)
      restore()

      expect(fixtureEl.querySelectorAll('.otp-slot')).toHaveLength(4)
    })
  })

  describe('attributes changed after the start', () => {
    it('shows a new title in the tooltip and in the name it gave', async () => {
      fixtureEl.innerHTML = '<button type="button" id="button" title="Mute"></button>'
      const button = find('#button')
      const tooltip = new Tooltip(button, { animation: false, trigger: 'manual' })
      button.title = 'Unmute'
      await observed()

      expect(button.hasAttribute('title')).toBe(false)
      expect(button.getAttribute('aria-label')).toBe('Unmute')
      await tooltip.show()
      expect(document.querySelector('.tooltip-inner')!.textContent).toBe('Unmute')

      button.title = 'Mute again'
      await observed()
      expect(document.querySelector('.tooltip-inner')!.textContent).toBe('Mute again')
      expect(tooltip._isShown()).toBe(true)
    })

    it('updates the name after dispose and a new start', () => {
      fixtureEl.innerHTML = '<button type="button" id="button" title="Old"></button>'
      const button = find('#button')
      new Tooltip(button).dispose()
      button.title = 'New'
      const tooltip = new Tooltip(button)

      expect(button.getAttribute('aria-label')).toBe('New')
      tooltip.dispose()
      expect(button.title).toBe('New')
    })

    it('keeps a name written in the markup', async () => {
      fixtureEl.innerHTML = '<button type="button" id="button" title="Old" aria-label="Sound"></button>'
      const button = find('#button')
      const tooltip = new Tooltip(button)
      button.title = 'New'
      await observed()

      expect(button.getAttribute('aria-label')).toBe('Sound')
      tooltip.dispose()
    })

    it('changes only the header of an open popover', async () => {
      fixtureEl.innerHTML = '<button type="button" id="button" title="Old" data-bs-content="Text">Open</button>'
      const popover = new Popover(find('#button'), { animation: false })
      await popover.show()
      const body = document.querySelector('.popover-body')
      find('#button').title = 'New'
      await observed()

      expect(document.querySelector('.popover-header')!.textContent).toBe('New')
      expect(document.querySelector('.popover-body')).toBe(body)
      popover.dispose()
    })

    it('follows the bounds and the step of a number input', async () => {
      fixtureEl.innerHTML = '<input id="field" value="5" max="5" step="1">'
      const field = find<HTMLInputElement>('#field')
      const input = new NumberInput(field)
      const increment = find<HTMLButtonElement>('[data-bs-number-input-action="increment"]')
      expect(increment.disabled).toBe(true)

      field.max = '10'
      field.step = '0.5'
      await observed()
      expect(increment.disabled).toBe(false)
      expect(field.getAttribute('aria-valuemax')).toBe('10.0')
      expect(field.inputMode).toBe('decimal')
      increment.click()
      expect(field.value).toBe('5.5')

      field.removeAttribute('max')
      await observed()
      expect(field.hasAttribute('aria-valuemax')).toBe(false)
      input.dispose()
    })

    it('leaves the value alone when a new bound excludes it', async () => {
      fixtureEl.innerHTML = '<input id="field" value="5" inputmode="text">'
      const field = find<HTMLInputElement>('#field')
      const input = new NumberInput(field)
      field.max = '3'
      await observed()

      expect(field.value).toBe('5')
      expect(field.inputMode).toBe('text')
      input.increment()
      expect(field.value).toBe('3')
      input.dispose()
    })
  })

  describe('a clipboard button disposed while it says "Copied"', () => {
    const markup = '<button type="button" id="button"><span class="clipboard-label">Copy</span><span class="clipboard-feedback" hidden>Copied</span></button>'

    it('gets its label back', () => {
      fixtureEl.innerHTML = markup
      const clipboard = new Clipboard(find('#button'))
      clipboard._showCopied()
      clipboard.dispose()

      expect(find('.clipboard-label').hidden).toBe(false)
      expect(find('.clipboard-feedback').hidden).toBe(true)
    })

    it('starts with its label from saved HTML', () => {
      fixtureEl.innerHTML = markup
      const first = new Clipboard(find('#button'))
      first._showCopied()
      const { innerHTML } = fixtureEl
      first.dispose()
      fixtureEl.innerHTML = innerHTML
      const second = new Clipboard(find('#button'))

      expect(find('.clipboard-label').hidden).toBe(false)
      expect(find('.clipboard-feedback').hidden).toBe(true)
      second.dispose()
    })
  })

  describe('dispose() of an open overlay', () => {
    const transition = '<style>.fade,.offcanvas{transition:opacity .2s linear}</style>'

    it.each(['open', 'closing'])('takes a modal that is %s off the page', async (state) => {
      fixtureEl.innerHTML = `${transition}<div class="modal fade" id="dialog" tabindex="-1" style="display: none"><div class="modal-dialog"></div></div>`
      const element = find('#dialog')
      const modal = new Modal(element)
      await modal.show()
      if (state === 'closing') {
        void modal.hide()
      }
      modal.dispose()

      expect(element.style.display).toBe('none')
      expect(element.classList.contains('show')).toBe(false)
      expect(element.hasAttribute('aria-modal')).toBe(false)
      expect(document.querySelector('.modal-backdrop')).toBeNull()

      const next = new Modal(element)
      await next.show()
      expect(element.style.display).toBe('block')
      next.dispose()
    })

    it('leaves a modal alone that the plugin did not open', () => {
      fixtureEl.innerHTML = '<div class="modal show" id="dialog" style="display: block"><div class="modal-dialog"></div></div>'
      new Modal(find('#dialog')).dispose()

      expect(find('#dialog').style.display).toBe('block')
      expect(find('#dialog').classList.contains('show')).toBe(true)
    })

    it.each(['opening', 'open', 'closing'])('takes an offcanvas that is %s off the page', async (state) => {
      fixtureEl.innerHTML = `${transition}<div class="offcanvas" id="dialog" tabindex="-1"></div>`
      const element = find('#dialog')
      const offcanvas = new Offcanvas(element)
      const shown = offcanvas.show()
      if (state !== 'opening') {
        await shown
      }
      if (state === 'closing') {
        void offcanvas.hide()
      }
      offcanvas.dispose()

      // On a touch device the swipe support leaves its own class, which has no styles here
      element.classList.remove('pointer-event')
      expect(element.className).toBe('offcanvas')
      expect(element.hasAttribute('aria-modal')).toBe(false)
    })

    it('closes an open dropdown', () => {
      fixtureEl.innerHTML = '<div class="dropdown"><button type="button" id="toggle" data-bs-toggle="dropdown">Menu</button><div class="dropdown-menu"></div></div>'
      const dropdown = new Dropdown(find('#toggle'))
      void dropdown.show()
      dropdown.dispose()

      expect(find('.dropdown-menu').classList.contains('show')).toBe(false)
      expect(find('#toggle').classList.contains('show')).toBe(false)
      expect(find('#toggle').getAttribute('aria-expanded')).toBe('false')
    })
  })
})
