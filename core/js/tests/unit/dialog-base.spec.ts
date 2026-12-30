import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import DialogBase from '../../src/bootstrap/dialog-base'
import type { DialogBaseShowOptions } from '../../src/bootstrap/dialog-base'
import EventHandler from '../../src/bootstrap/dom/event-handler'
import Modal from '../../src/bootstrap/modal'
import Offcanvas from '../../src/bootstrap/offcanvas'
import { clearFixture, getFixture } from '../helpers/fixture'

// The smallest subclass: no transition, and the hooks only record their calls
class TestDialog extends DialogBase {
  modal = true
  calls: string[] = []

  static get NAME(): string {
    return 'testdialog'
  }

  static get Default() {
    return { backdrop: true, keyboard: true }
  }

  static get DefaultType() {
    return { backdrop: '(boolean|string)', keyboard: 'boolean' }
  }

  show(relatedTarget?: HTMLElement): void {
    if (this._isShown || !this._prepareShow(relatedTarget)) {
      return
    }

    this._openElement()
    EventHandler.trigger(this._element, 'shown.bs.testdialog', { relatedTarget })
  }

  hide(): void {
    if (!this._isShown) {
      return
    }

    this.calls.push('hide')
    this._isShown = false
    this._element.close()
    EventHandler.trigger(this._element, 'hidden.bs.testdialog')
  }

  _getShowOptions(): DialogBaseShowOptions {
    return { modal: this.modal, preventBodyScroll: this.modal }
  }

  _onCancel(): void {
    this.calls.push('cancel')
  }

  _onNativeClose(): void {
    this.calls.push('nativeClose')
    this._isShown = false
  }
}

describe('DialogBase', () => {
  let fixtureEl: HTMLElement

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  afterEach(() => {
    vi.restoreAllMocks()

    for (const el of document.querySelectorAll<HTMLDialogElement>('dialog[open]')) {
      el.close()
    }

    document.querySelector('#detached-dialog')?.remove()
    clearFixture()
  })

  const createDialog = (config?: Record<string, unknown>) => {
    fixtureEl.innerHTML = '<button type="button" id="trigger">Open</button><dialog><input type="text"><dialog id="inner"><input type="text"></dialog></dialog>'
    const element = fixtureEl.querySelector('dialog')!

    return { element, dialog: new TestDialog(element, config) }
  }

  const pressEscape = (target: Element) => {
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    target.dispatchEvent(event)

    return event
  }

  const dispatchCancel = (target: Element) => {
    const event = new Event('cancel', { cancelable: true, bubbles: true })
    target.dispatchEvent(event)

    return event
  }

  const nextTask = () => new Promise<void>((resolve) => setTimeout(resolve, 20))

  describe('NAME', () => {
    it('should have its own name, which a subclass overrides', () => {
      expect(DialogBase.NAME).toBe('dialogbase')
      expect(TestDialog.NAME).toBe('testdialog')
      expect(TestDialog.EVENT_KEY).toBe('.bs.testdialog')
    })
  })

  describe('subclasses', () => {
    it('should be the base class of Modal and Offcanvas', () => {
      fixtureEl.innerHTML = '<dialog class="modal"><div class="modal-dialog"></div></dialog><dialog class="offcanvas offcanvas-start"></dialog>'

      expect(new Modal(fixtureEl.querySelector<HTMLElement>('.modal')!)).toBeInstanceOf(DialogBase)
      expect(new Offcanvas(fixtureEl.querySelector<HTMLElement>('.offcanvas')!)).toBeInstanceOf(DialogBase)
    })
  })

  describe('show', () => {
    it('should open with showModal() by default and fire show with the related target', () => {
      const { element, dialog } = createDialog()
      const trigger = fixtureEl.querySelector<HTMLElement>('#trigger')!
      const onShow = vi.fn()
      element.addEventListener('show.bs.testdialog', onShow)

      dialog.show(trigger)

      expect(element.open).toBe(true)
      expect(element.matches(':modal')).toBe(true)
      expect(dialog._isShown).toBe(true)
      expect(dialog._openedAsModal).toBe(true)
      expect(onShow).toHaveBeenCalledTimes(1)
      expect(onShow.mock.calls[0][0].relatedTarget).toBe(trigger)
    })

    it('should open with show() when the subclass asks for a non-modal dialog', () => {
      const { element, dialog } = createDialog()
      dialog.modal = false

      dialog.show()

      expect(element.open).toBe(true)
      expect(element.matches(':modal')).toBe(false)
      expect(dialog._openedAsModal).toBe(false)
    })

    it('should not open when a listener prevents show', () => {
      const { element, dialog } = createDialog()
      element.addEventListener('show.bs.testdialog', (event) => event.preventDefault())

      dialog.show()

      expect(element.open).toBe(false)
      expect(dialog._isShown).toBe(false)
    })

    it('should remember the element that gets the focus back', () => {
      const { dialog } = createDialog()
      const trigger = fixtureEl.querySelector<HTMLElement>('#trigger')!

      dialog.show(trigger)

      expect(dialog._returnFocusTarget).toBe(trigger)
    })

    it('should attach an element that is not in the document before opening it', () => {
      const element = document.createElement('dialog')
      element.id = 'detached-dialog'
      const dialog = new TestDialog(element)

      dialog.show()

      expect(element.isConnected).toBe(true)
      expect(element.open).toBe(true)
    })

    it('should leave alone a dialog that is already open', () => {
      const { element, dialog } = createDialog()
      element.show()
      const showModal = vi.spyOn(element, 'showModal')

      dialog.show()

      expect(showModal).not.toHaveBeenCalled()
      expect(dialog._openedAsModal).toBe(false)
    })

    it('should throw with the name of the component when the element is not a dialog', () => {
      fixtureEl.innerHTML = '<div></div>'
      const dialog = new TestDialog(fixtureEl.querySelector('div')!)

      expect(() => dialog.show()).toThrowError('TESTDIALOG: The testdialog has to be a <dialog> element.')
    })
  })

  describe('toggle', () => {
    it('should show a hidden dialog and hide a shown one', () => {
      const { element, dialog } = createDialog()

      dialog.toggle()
      expect(element.open).toBe(true)

      dialog.toggle()
      expect(element.open).toBe(false)
    })
  })

  describe('keyboard', () => {
    it('should call the cancel hook and then hide on Escape', () => {
      const { element, dialog } = createDialog()
      dialog.show()

      const event = pressEscape(element.querySelector('input')!)

      expect(event.defaultPrevented).toBe(true)
      expect(dialog.calls).toEqual(['cancel', 'hide'])
      expect(element.open).toBe(false)
    })

    it('should handle the native cancel event the same way', () => {
      const { element, dialog } = createDialog()
      dialog.show()

      const event = dispatchCancel(element)

      expect(event.defaultPrevented).toBe(true)
      expect(dialog.calls).toEqual(['cancel', 'hide'])
    })

    it('should close a non-modal dialog on Escape, which gets no cancel event', () => {
      const { element, dialog } = createDialog()
      dialog.modal = false
      dialog.show()

      pressEscape(element.querySelector('input')!)

      expect(element.open).toBe(false)
    })

    it('should stay open and fire hidePrevented when keyboard is off', () => {
      const { element, dialog } = createDialog({ keyboard: false })
      const onHidePrevented = vi.fn()
      element.addEventListener('hidePrevented.bs.testdialog', onHidePrevented)
      dialog.show()

      const event = pressEscape(element.querySelector('input')!)

      expect(event.defaultPrevented).toBe(true)
      expect(dialog.calls).toEqual([])
      expect(element.open).toBe(true)
      expect(onHidePrevented).toHaveBeenCalledTimes(1)
    })

    it('should ignore Escape from a dialog inside this one', () => {
      const { element, dialog } = createDialog()
      dialog.show()
      const inner = element.querySelector<HTMLDialogElement>('#inner')!
      inner.show()

      const event = pressEscape(inner.querySelector('input')!)

      expect(event.defaultPrevented).toBe(false)
      expect(element.open).toBe(true)
    })

    it('should ignore other keys, a prevented Escape and a closed dialog', () => {
      const { element, dialog } = createDialog()
      const input = element.querySelector('input')!

      pressEscape(input)
      expect(dialog.calls).toEqual([])

      dialog.show()
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
      input.addEventListener('keydown', (event) => event.preventDefault(), { once: true })
      pressEscape(input)

      expect(dialog.calls).toEqual([])
      expect(element.open).toBe(true)
    })

    it('should ignore a cancel event that bubbles up from a field', () => {
      const { element, dialog } = createDialog()
      dialog.show()

      const event = dispatchCancel(element.querySelector('input')!)

      expect(event.defaultPrevented).toBe(false)
      expect(element.open).toBe(true)
    })
  })

  describe('native close', () => {
    it('should call the hook when the dialog closed without hide()', async () => {
      const { element, dialog } = createDialog()
      dialog.show()

      element.close()
      await nextTask()

      expect(dialog.calls).toEqual(['nativeClose'])
    })

    it('should not call the hook after hide()', async () => {
      const { dialog } = createDialog()
      dialog.show()

      dialog.hide()
      await nextTask()

      expect(dialog.calls).toEqual(['hide'])
    })
  })

  describe('dispose', () => {
    it('should remove its native listeners and keep the ones of the page', async () => {
      const { element, dialog } = createDialog()
      const handleCancel = vi.spyOn(dialog, '_handleCancel')
      const handleClose = vi.spyOn(dialog, '_handleClose')
      const onCancel = vi.fn()
      element.addEventListener('cancel', onCancel)
      dialog.show()

      dialog.dispose()
      const event = dispatchCancel(element)
      pressEscape(element.querySelector('input')!)
      element.close()
      await nextTask()

      expect(event.defaultPrevented).toBe(false)
      expect(handleCancel).not.toHaveBeenCalled()
      expect(handleClose).not.toHaveBeenCalled()
      expect(onCancel).toHaveBeenCalledTimes(1)
      expect(TestDialog.getInstance(element)).toBeNull()
    })
  })
})
