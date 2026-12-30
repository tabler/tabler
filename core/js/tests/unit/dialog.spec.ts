import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import Dialog from '../../src/bootstrap/dialog'
import Toast from '../../src/bootstrap/toast'
import { clearFixture, getFixture } from '../helpers/fixture'

describe('Dialog', () => {
  let fixtureEl: HTMLElement

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  afterEach(() => {
    clearFixture()
    vi.restoreAllMocks()
    document.documentElement.classList.remove('dialog-open')
    document.body.style.overflow = ''
    document.body.style.paddingRight = ''
  })

  const createDialogHTML = () => ['<dialog class="dialog">', '  <div class="dialog-header">', '    <h5 class="dialog-title">Dialog</h5>', '    <button type="button" class="btn-close" data-bs-dismiss="dialog"></button>', '  </div>', '  <div class="dialog-body"><p>Content</p></div>', '</dialog>'].join('')

  const clickDialog = (element: Element) => {
    element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  }

  const dispatchCancel = (element: Element) => element.dispatchEvent(new Event('cancel', { cancelable: true, bubbles: true }))

  describe('VERSION', () => {
    it('should return plugin version', () => {
      expect(typeof Dialog.VERSION).toBe('string')
    })
  })

  describe('Default', () => {
    it('should return plugin default config', () => {
      expect(Dialog.Default).toBeDefined()
      expect(Dialog.Default.backdrop).toBe(true)
      expect(Dialog.Default.keyboard).toBe(true)
    })
  })

  describe('DefaultType', () => {
    it('should return plugin default type config', () => {
      expect(Dialog.DefaultType).toBeDefined()
      expect(Dialog.DefaultType.backdrop).toBe('(boolean|string)')
    })
  })

  describe('NAME', () => {
    it('should return plugin name', () => {
      expect(Dialog.NAME).toBe('dialog')
    })
  })

  describe('constructor', () => {
    it('should create dialog instance', () => {
      fixtureEl.innerHTML = createDialogHTML()
      const dialogEl = fixtureEl.querySelector('.dialog')!
      const dialog = new Dialog(dialogEl)

      expect(dialog).toBeInstanceOf(Dialog)
      expect(Dialog.getInstance(dialogEl)).toBe(dialog)
    })

    it('should find dialog element', () => {
      fixtureEl.innerHTML = createDialogHTML()
      const dialogEl = fixtureEl.querySelector('.dialog')!
      const dialog = new Dialog(dialogEl)

      expect(dialog._dialog).not.toBeNull()
    })
  })

  describe('toggle', () => {
    it('should show when hidden', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDialogHTML()
        const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
        const dialog = new Dialog(dialogEl)

        dialogEl.addEventListener('shown.bs.dialog', () => {
          expect(dialogEl.open).toBe(true)
          resolve()
        })

        dialog.toggle()
      })
    })

    it('should hide when shown', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDialogHTML()
        const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
        const dialog = new Dialog(dialogEl)

        dialogEl.addEventListener('shown.bs.dialog', () => {
          dialogEl.addEventListener('hidden.bs.dialog', () => {
            expect(dialogEl.open).toBe(false)
            resolve()
          })

          dialog.toggle()
        })

        dialog.show()
      })
    })
  })

  describe('show', () => {
    it('should show dialog', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDialogHTML()
        const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
        const dialog = new Dialog(dialogEl)

        dialogEl.addEventListener('shown.bs.dialog', () => {
          expect(dialogEl.open).toBe(true)
          expect(document.documentElement.classList.contains('dialog-open')).toBe(true)
          resolve()
        })

        dialog.show()
      })
    })

    it('should not show if already shown', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDialogHTML()
        const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
        const dialog = new Dialog(dialogEl)

        dialogEl.addEventListener('shown.bs.dialog', () => {
          dialog.show()
          setTimeout(() => {
            expect(dialogEl.open).toBe(true)
            resolve()
          }, 30)
        })

        dialog.show()
      })
    })

    it('should not show if show event is prevented', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDialogHTML()
        const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
        const dialog = new Dialog(dialogEl)

        dialogEl.addEventListener('show.bs.dialog', (event) => {
          event.preventDefault()
          setTimeout(() => {
            expect(dialogEl.open).toBe(false)
            resolve()
          }, 30)
        })

        dialog.show()
      })
    })

    it('should pass relatedTarget in show event', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDialogHTML() + '<button id="trigger">Open</button>'
        const dialogEl = fixtureEl.querySelector('.dialog')!
        const trigger = fixtureEl.querySelector('#trigger') as HTMLElement
        const dialog = new Dialog(dialogEl)

        dialogEl.addEventListener('show.bs.dialog', (event: any) => {
          expect(event.relatedTarget).toBe(trigger)
          resolve()
        })

        dialog.show(trigger)
      })
    })
  })

  describe('return focus', () => {
    const open = (trigger: HTMLElement, el: Element, instance: Dialog, via: 'active' | 'related') =>
      new Promise<void>((resolve) => {
        el.addEventListener('shown.bs.dialog', () => resolve(), { once: true })
        trigger.focus()
        instance.show(via === 'related' ? trigger : undefined)
      })

    const close = (el: Element, instance: Dialog) =>
      new Promise<void>((resolve) => {
        el.addEventListener('hidden.bs.dialog', () => resolve(), { once: true })
        instance.hide()
      })

    const setup = () => {
      fixtureEl.innerHTML = `<button id="trigger">Open</button><button id="other">Other</button>${createDialogHTML()}`
      const el = fixtureEl.querySelector('.dialog')!
      return {
        el,
        instance: new Dialog(el),
        trigger: fixtureEl.querySelector<HTMLElement>('#trigger')!,
        other: fixtureEl.querySelector<HTMLElement>('#other')!,
      }
    }

    it('should focus the previously focused element on hide', async () => {
      const { el, instance, trigger } = setup()

      await open(trigger, el, instance, 'active')
      await close(el, instance)

      expect(document.activeElement).toBe(trigger)
    })

    it('should focus the relatedTarget on hide', async () => {
      const { el, instance, trigger } = setup()

      await open(trigger, el, instance, 'related')
      trigger.blur()
      await close(el, instance)

      expect(document.activeElement).toBe(trigger)
    })

    it('should not steal focus when the app moved it elsewhere', async () => {
      const { el, instance, trigger, other } = setup()

      await open(trigger, el, instance, 'active')
      el.addEventListener('hidden.bs.dialog', () => other.focus(), { once: true })
      await close(el, instance)

      expect(document.activeElement).toBe(other)
    })

    it('should focus a previously focused SVG element on hide', async () => {
      const { el, instance } = setup()
      fixtureEl.insertAdjacentHTML('afterbegin', '<svg id="svg-trigger" tabindex="0" width="16" height="16"><rect width="16" height="16" /></svg>')
      const svg = fixtureEl.querySelector<SVGSVGElement>('#svg-trigger')!

      await new Promise<void>((resolve) => {
        el.addEventListener('shown.bs.dialog', () => resolve(), { once: true })
        svg.focus()
        instance.show()
      })
      await close(el, instance)

      expect(document.activeElement).toBe(svg)
    })

    it('should restore focus when a hidden listener disposes the instance', async () => {
      const { el, instance, trigger } = setup()

      await open(trigger, el, instance, 'active')
      el.addEventListener('hidden.bs.dialog', () => instance.dispose(), { once: true })
      await close(el, instance)

      expect(document.activeElement).toBe(trigger)
    })

    it('should not restore focus when a hidden listener opens a new instance', async () => {
      const { el, instance, trigger, other } = setup()
      const focusTrigger = vi.spyOn(trigger, 'focus')
      let replacement: Dialog | undefined

      await open(trigger, el, instance, 'active')
      const reopened = new Promise<void>((resolve) => {
        el.addEventListener('shown.bs.dialog', () => resolve(), { once: true })
      })
      el.addEventListener(
        'hidden.bs.dialog',
        () => {
          instance.dispose()
          replacement = new Dialog(el)
          replacement.show(other)
        },
        { once: true },
      )
      focusTrigger.mockClear()
      await close(el, instance)

      expect(focusTrigger).not.toHaveBeenCalled()

      await reopened
      await close(el, replacement!)

      expect(document.activeElement).toBe(other)
    })

    it('should keep the new target when a hidden listener reopens it', async () => {
      const { el, instance, trigger, other } = setup()

      await open(trigger, el, instance, 'active')
      const reopened = new Promise<void>((resolve) => {
        el.addEventListener('shown.bs.dialog', () => resolve(), { once: true })
      })
      el.addEventListener('hidden.bs.dialog', () => instance.show(other), { once: true })
      await close(el, instance)
      await reopened
      await close(el, instance)

      expect(document.activeElement).toBe(other)
    })

    it('should unwrap a jQuery trigger', async () => {
      const { el, instance, trigger } = setup()

      await new Promise<void>((resolve) => {
        el.addEventListener('shown.bs.dialog', () => resolve(), { once: true })
        instance.show({ jquery: '3.7.1', 0: trigger, length: 1 } as never)
      })
      await close(el, instance)

      expect(document.activeElement).toBe(trigger)
    })

    it('should ignore the dialog itself as the trigger', async () => {
      const { el, instance, trigger } = setup()

      await new Promise<void>((resolve) => {
        el.addEventListener('shown.bs.dialog', () => resolve(), { once: true })
        trigger.focus()
        instance.show(el as HTMLElement)
      })
      await close(el, instance)

      expect(document.activeElement).toBe(trigger)
    })

    it('should focus the Data API trigger on hide', async () => {
      fixtureEl.innerHTML = `<button data-tblr-toggle="dialog" data-tblr-target="#testDialog">Open</button>${createDialogHTML().replace('class="dialog"', 'class="dialog" id="testDialog"')}`
      const el = fixtureEl.querySelector<HTMLElement>('#testDialog')!
      const btn = fixtureEl.querySelector<HTMLElement>('[data-tblr-toggle="dialog"]')!

      await new Promise<void>((resolve) => {
        el.addEventListener('shown.bs.dialog', () => resolve(), { once: true })
        btn.click()
      })
      await close(el, Dialog.getInstance(el) as Dialog)

      expect(document.activeElement).toBe(btn)
    })
  })

  describe('hide', () => {
    it('should hide dialog', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDialogHTML()
        const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
        const dialog = new Dialog(dialogEl)

        dialogEl.addEventListener('shown.bs.dialog', () => {
          dialog.hide()
        })

        dialogEl.addEventListener('hidden.bs.dialog', () => {
          expect(dialogEl.open).toBe(false)
          expect(dialogEl.classList.contains('hiding')).toBe(false)
          resolve()
        })

        dialog.show()
      })
    })

    it('should not hide if not shown', () => {
      fixtureEl.innerHTML = createDialogHTML()
      const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
      const dialog = new Dialog(dialogEl)

      dialog.hide()
      expect(dialogEl.open).toBe(false)
    })

    it('should not hide if hide event is prevented', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDialogHTML()
        const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
        const dialog = new Dialog(dialogEl)

        dialogEl.addEventListener('shown.bs.dialog', () => {
          dialogEl.addEventListener('hide.bs.dialog', (event) => {
            event.preventDefault()
            setTimeout(() => {
              expect(dialogEl.open).toBe(true)
              resolve()
            }, 30)
          })

          dialog.hide()
        })

        dialog.show()
      })
    })
  })

  describe('dispose', () => {
    it('should dispose dialog', () => {
      fixtureEl.innerHTML = createDialogHTML()
      const dialogEl = fixtureEl.querySelector('.dialog')!
      const dialog = new Dialog(dialogEl)

      dialog.dispose()
      expect(Dialog.getInstance(dialogEl)).toBeNull()
    })

    it('should close the dialog and restore scroll when disposed while open', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDialogHTML()
        const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
        const dialog = new Dialog(dialogEl)

        dialogEl.addEventListener('shown.bs.dialog', () => {
          dialog.dispose()
          expect(dialogEl.open).toBe(false)
          expect(document.documentElement.classList.contains('dialog-open')).toBe(false)
          expect(document.body.style.overflow).toBe('')
          resolve()
        })

        dialog.show()
      })
    })
  })

  describe('handleUpdate', () => {
    it('should not throw', () => {
      fixtureEl.innerHTML = createDialogHTML()
      const dialogEl = fixtureEl.querySelector('.dialog')!
      const dialog = new Dialog(dialogEl)

      expect(() => dialog.handleUpdate()).not.toThrow()
    })
  })

  describe('_isAnimated', () => {
    it('should be animated by default', () => {
      fixtureEl.innerHTML = createDialogHTML()

      expect(new Dialog(fixtureEl.querySelector<HTMLElement>('.dialog')!)._isAnimated()).toBe(true)
    })
  })

  describe('keyboard', () => {
    it('should close on native cancel (Escape) when keyboard is true', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDialogHTML()
        const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
        const dialog = new Dialog(dialogEl, { keyboard: true })

        dialogEl.addEventListener('shown.bs.dialog', () => {
          dialogEl.addEventListener('hidden.bs.dialog', () => {
            expect(dialogEl.open).toBe(false)
            resolve()
          })

          dispatchCancel(dialogEl)
        })

        dialog.show()
      })
    })

    it('should not close on cancel when keyboard is false', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDialogHTML()
        const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
        const dialog = new Dialog(dialogEl, { keyboard: false })

        dialogEl.addEventListener('shown.bs.dialog', () => {
          dispatchCancel(dialogEl)

          setTimeout(() => {
            expect(dialogEl.open).toBe(true)
            resolve()
          }, 30)
        })

        dialog.show()
      })
    })

    it('should always preventDefault on cancel so the browser never closes the dialog itself', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDialogHTML()
        const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
        const dialog = new Dialog(dialogEl)

        dialogEl.addEventListener('shown.bs.dialog', () => {
          const cancelEvent = new Event('cancel', { cancelable: true, bubbles: true })
          dialogEl.dispatchEvent(cancelEvent)

          expect(cancelEvent.defaultPrevented).toBe(true)
          resolve()
        })

        dialog.show()
      })
    })
  })

  describe('native close', () => {
    it('should clean up dialog-open state and fire hidden once when closed natively, bypassing hide()', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDialogHTML()
        const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
        const dialog = new Dialog(dialogEl)

        let hiddenCount = 0
        dialogEl.addEventListener('hidden.bs.dialog', () => {
          hiddenCount += 1
        })

        dialogEl.addEventListener('shown.bs.dialog', () => {
          dialogEl.close()

          setTimeout(() => {
            expect(dialogEl.classList.contains('hiding')).toBe(false)
            expect(document.documentElement.classList.contains('dialog-open')).toBe(false)
            expect(hiddenCount).toBe(1)
            resolve()
          }, 30)
        })

        dialog.show()
      })
    })
  })

  describe('getInstance', () => {
    it('should return null if no instance', () => {
      expect(Dialog.getInstance(fixtureEl)).toBeNull()
    })

    it('should return dialog instance', () => {
      fixtureEl.innerHTML = createDialogHTML()
      const dialogEl = fixtureEl.querySelector('.dialog')!
      const dialog = new Dialog(dialogEl)

      expect(Dialog.getInstance(dialogEl)).toBe(dialog)
    })
  })

  describe('getOrCreateInstance', () => {
    it('should return existing instance', () => {
      fixtureEl.innerHTML = createDialogHTML()
      const dialogEl = fixtureEl.querySelector('.dialog')!
      const dialog = new Dialog(dialogEl)

      expect(Dialog.getOrCreateInstance(dialogEl)).toBe(dialog)
    })

    it('should create new instance', () => {
      fixtureEl.innerHTML = createDialogHTML()
      const dialogEl = fixtureEl.querySelector('.dialog')!

      expect(Dialog.getInstance(dialogEl)).toBeNull()
      expect(Dialog.getOrCreateInstance(dialogEl)).toBeInstanceOf(Dialog)
    })
  })

  describe('_triggerBackdropTransition', () => {
    it('should add and remove dialog-static class', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDialogHTML()
        const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
        const dialog = new Dialog(dialogEl, { keyboard: false })

        dialogEl.addEventListener('shown.bs.dialog', () => {
          dialogEl.addEventListener('hidePrevented.bs.dialog', () => {
            setTimeout(() => {
              expect(dialogEl.classList.contains('dialog-static')).toBe(false)
              resolve()
            }, 30)
          })

          dispatchCancel(dialogEl)
          expect(dialogEl.classList.contains('dialog-static')).toBe(true)
        })

        dialog.show()
      })
    })

    it('should not transition if hidePrevented is prevented', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDialogHTML()
        const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
        const dialog = new Dialog(dialogEl, { keyboard: false })

        dialogEl.addEventListener('shown.bs.dialog', () => {
          dialogEl.addEventListener('hidePrevented.bs.dialog', (event) => {
            event.preventDefault()
            setTimeout(() => {
              expect(dialogEl.open).toBe(true)
              expect(dialogEl.classList.contains('dialog-static')).toBe(false)
              resolve()
            }, 30)
          })

          dispatchCancel(dialogEl)
        })

        dialog.show()
      })
    })
  })

  describe('backdrop click', () => {
    it('should hide when the click targets the dialog itself (::backdrop click)', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDialogHTML()
        const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
        const dialog = new Dialog(dialogEl, { backdrop: true })

        dialogEl.addEventListener('shown.bs.dialog', () => {
          dialogEl.addEventListener('hidden.bs.dialog', () => {
            expect(dialogEl.open).toBe(false)
            resolve()
          })

          clickDialog(dialogEl)
        })

        dialog.show()
      })
    })

    it('should not hide when the click targets content inside the dialog', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDialogHTML()
        const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
        const content = dialogEl.querySelector('.dialog-body')!
        const dialog = new Dialog(dialogEl)

        dialogEl.addEventListener('shown.bs.dialog', () => {
          clickDialog(content)

          setTimeout(() => {
            expect(dialogEl.open).toBe(true)
            resolve()
          }, 50)
        })

        dialog.show()
      })
    })

    it('should trigger backdrop transition with static backdrop', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDialogHTML()
        const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
        const dialog = new Dialog(dialogEl, { backdrop: 'static' })

        dialogEl.addEventListener('shown.bs.dialog', () => {
          dialogEl.addEventListener('hidePrevented.bs.dialog', () => {
            expect(dialogEl.open).toBe(true)
            resolve()
          })

          clickDialog(dialogEl)
        })

        dialog.show()
      })
    })

    it('should not hide when backdrop is false', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDialogHTML()
        const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
        const dialog = new Dialog(dialogEl, { backdrop: false })

        dialogEl.addEventListener('shown.bs.dialog', () => {
          clickDialog(dialogEl)

          setTimeout(() => {
            expect(dialogEl.open).toBe(true)
            resolve()
          }, 30)
        })

        dialog.show()
      })
    })
  })

  describe('show behavior', () => {
    it('should append to body if not already in DOM', () => {
      const dialogEl = document.createElement('dialog')
      dialogEl.classList.add('dialog')

      const dialog = new Dialog(dialogEl)

      return new Promise<void>((resolve) => {
        dialogEl.addEventListener('shown.bs.dialog', () => {
          expect(document.body.contains(dialogEl)).toBe(true)
          dialog.dispose()
          dialogEl.remove()
          resolve()
        })

        dialog.show()
      })
    })

    it('should scroll the dialog and its body to top', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDialogHTML()
        const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
        const body = dialogEl.querySelector('.dialog-body') as HTMLElement
        const dialog = new Dialog(dialogEl)

        dialogEl.addEventListener('shown.bs.dialog', () => {
          expect(dialogEl.scrollTop).toBe(0)
          expect(body.scrollTop).toBe(0)
          resolve()
        })

        dialog.show()
      })
    })
  })

  describe('stacked', () => {
    const createStackedHTML = () =>
      [
        '<dialog class="dialog" id="parentDialog">',
        '    <button id="openChild" data-bs-toggle="dialog" data-bs-target="#childDialog">Open</button>',
        '    <button id="openOther" data-bs-toggle="dialog" data-bs-target="#otherDialog">Swap</button>',
        '</dialog>',
        '<dialog class="dialog" id="childDialog" data-bs-stacked="true">',
        '  <button data-bs-dismiss="dialog">Close</button>',
        '</dialog>',
        '<dialog class="dialog" id="otherDialog">',
        '</dialog>',
      ].join('')

    const openStack = () =>
      new Promise<{ parentEl: HTMLElement; childEl: HTMLElement; parent: Dialog; child: Dialog }>((resolve) => {
        fixtureEl.innerHTML = createStackedHTML()

        const parentEl = fixtureEl.querySelector<HTMLElement>('#parentDialog')!
        const childEl = fixtureEl.querySelector<HTMLElement>('#childDialog')!
        const parent = new Dialog(parentEl)

        parentEl.addEventListener('shown.bs.dialog', () => {
          fixtureEl.querySelector<HTMLElement>('#openChild')!.click()
        })

        childEl.addEventListener('shown.bs.dialog', () => {
          resolve({ parentEl, childEl, parent, child: Dialog.getInstance(childEl) as Dialog })
        })

        parent.show()
      })

    it('should have stacked disabled by default', () => {
      expect(Dialog.Default.stacked).toBe(false)
    })

    it('should keep the open dialog shown and mark it as stacked', async () => {
      const { parentEl, childEl, parent, child } = await openStack()

      expect(parent._isShown).toBe(true)
      expect(child._isShown).toBe(true)
      expect(parentEl.classList.contains('dialog-stacked')).toBe(true)
      expect(parentEl.matches(':modal')).toBe(true)
      expect(childEl.matches(':modal')).toBe(true)
    })

    it('should move focus to the stacked dialog', async () => {
      const { childEl } = await openStack()

      expect(childEl.contains(document.activeElement)).toBe(true)
    })

    it('should stack a third dialog on the top one', async () => {
      const { parent, child } = await openStack()
      const otherEl = fixtureEl.querySelector<HTMLElement>('#otherDialog')!
      const other = new Dialog(otherEl, { stacked: true })

      await other.show()
      expect(other._parent).toBe(child)

      await parent.hide()
      expect(other._isShown).toBe(false)
      expect(document.body.style.overflow).toBe('')
    })

    it('should return to the parent dialog when the stacked dialog is hidden', async () => {
      const { parentEl, childEl, parent, child } = await openStack()

      await new Promise<void>((resolve) => {
        childEl.addEventListener('hidden.bs.dialog', () => resolve())
        child.hide()
      })

      expect(parent._isShown).toBe(true)
      expect(parentEl.classList.contains('dialog-stacked')).toBe(false)
      expect(document.documentElement.classList.contains('dialog-open')).toBe(true)
      expect(document.body.style.overflow).toBe('hidden')
      expect(document.activeElement).toBe(fixtureEl.querySelector('#openChild'))
    })

    it('should hide the stacked dialog when its parent is hidden', async () => {
      const { parentEl, childEl, parent, child } = await openStack()

      await new Promise<void>((resolve) => {
        let hidden = 0
        const onHidden = () => {
          hidden += 1
          if (hidden === 2) {
            resolve()
          }
        }

        parentEl.addEventListener('hidden.bs.dialog', onHidden)
        childEl.addEventListener('hidden.bs.dialog', onHidden)
        parent.hide()
      })

      expect(parent._isShown).toBe(false)
      expect(child._isShown).toBe(false)
      expect(document.documentElement.classList.contains('dialog-open')).toBe(false)
      expect(document.body.style.overflow).toBe('')
    })

    it('should still swap dialogs when the target is not stacked', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createStackedHTML()

        const parentEl = fixtureEl.querySelector<HTMLElement>('#parentDialog')!
        const otherEl = fixtureEl.querySelector<HTMLElement>('#otherDialog')!
        const parent = new Dialog(parentEl)

        parentEl.addEventListener('shown.bs.dialog', () => {
          fixtureEl.querySelector<HTMLElement>('#openOther')!.click()
          expect(parent._isShown).toBe(false)
        })

        otherEl.addEventListener('shown.bs.dialog', () => {
          expect(parentEl.classList.contains('dialog-stacked')).toBe(false)
          resolve()
        })

        parent.show()
      })
    })

    it('should open as a regular dialog when no other dialog is open', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createStackedHTML()

        const childEl = fixtureEl.querySelector<HTMLElement>('#childDialog')!
        const child = new Dialog(childEl)

        childEl.addEventListener('shown.bs.dialog', () => {
          expect(child._parent).toBeNull()
          resolve()
        })

        child.show()
      })
    })
  })

  describe('data-tblr-toggle', () => {
    it('should open dialog via data-tblr-toggle="dialog"', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<button data-tblr-toggle="dialog" data-bs-target="#testDialog">Open</button>', '<dialog class="dialog" id="testDialog">', '</dialog>'].join('')

        const dialogEl = fixtureEl.querySelector('#testDialog')! as HTMLDialogElement
        const btn = fixtureEl.querySelector('[data-tblr-toggle="dialog"]') as HTMLElement

        dialogEl.addEventListener('shown.bs.dialog', () => {
          expect(dialogEl.open).toBe(true)
          resolve()
        })

        btn.click()
      })
    })

    it('should open dialog via data-tblr-toggle with data-tblr-target', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<button data-tblr-toggle="dialog" data-tblr-target="#testDialog">Open</button>', '<dialog class="dialog" id="testDialog">', '</dialog>'].join('')

        const dialogEl = fixtureEl.querySelector('#testDialog')! as HTMLDialogElement
        const btn = fixtureEl.querySelector('[data-tblr-toggle="dialog"]') as HTMLElement

        dialogEl.addEventListener('shown.bs.dialog', () => {
          expect(dialogEl.open).toBe(true)
          resolve()
        })

        btn.click()
      })
    })
  })

  describe('data-tblr-dismiss', () => {
    it('should close dialog via data-tblr-dismiss="dialog"', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<dialog class="dialog">', '  <button type="button" class="btn-close" data-tblr-dismiss="dialog"></button>', '</dialog>'].join('')

        const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
        const dismissBtn = fixtureEl.querySelector('[data-tblr-dismiss="dialog"]') as HTMLElement
        const dialog = new Dialog(dialogEl)

        dialogEl.addEventListener('shown.bs.dialog', () => {
          dismissBtn.click()
        })

        dialogEl.addEventListener('hidden.bs.dialog', () => {
          expect(dialogEl.open).toBe(false)
          resolve()
        })

        dialog.show()
      })
    })
  })

  describe('native dialog', () => {
    const setup = (markup = createDialogHTML(), config = {}) => {
      fixtureEl.innerHTML = markup
      const el = fixtureEl.querySelector<HTMLDialogElement>('.dialog')!
      return { el, dialog: new Dialog(el, config) }
    }

    const countHidden = (el: Element) => {
      const listener = vi.fn()
      el.addEventListener('hidden.bs.dialog', listener)
      return listener
    }

    const nextTask = () => new Promise((resolve) => setTimeout(resolve, 30))

    it('should throw on an element that is not a dialog', () => {
      const { dialog } = setup('<div class="dialog"></div>')

      expect(() => dialog.show()).toThrow(TypeError)
      expect(document.documentElement.classList.contains('dialog-open')).toBe(false)
    })

    it('should fire hidden once', async () => {
      const { el, dialog } = setup()
      const hidden = countHidden(el)

      await dialog.show()
      await dialog.hide()
      await nextTask()

      expect(hidden).toHaveBeenCalledTimes(1)
    })

    it('should stay open when a hidden listener opens it again', async () => {
      const { el, dialog } = setup()

      await dialog.show()
      el.addEventListener('hidden.bs.dialog', () => void dialog.show(), { once: true })
      await dialog.hide()
      await nextTask()

      expect(el.open).toBe(true)
      expect(dialog._isShown).toBe(true)
      expect(document.body.style.overflow).toBe('hidden')
    })

    it('should clean up when the browser closes it during the opening transition', async () => {
      const { el, dialog } = setup(createDialogHTML().replace('"dialog"', '"dialog"'))
      const shown = vi.fn()
      const hidden = countHidden(el)
      el.addEventListener('shown.bs.dialog', shown)
      el.style.transition = 'transform 0.2s'

      const promise = dialog.show()
      el.close()
      await promise

      expect(shown).not.toHaveBeenCalled()
      expect(hidden).toHaveBeenCalledTimes(1)
      expect(document.body.style.overflow).toBe('')
    })

    const pressEscape = (target: Element) => {
      const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
      target.dispatchEvent(event)
      return event.defaultPrevented
    }

    it('should hide on Escape and take the key from the browser', async () => {
      const { el, dialog } = setup()
      await dialog.show()

      expect(pressEscape(el.querySelector('button')!)).toBe(true)
      expect(dialog._isShown).toBe(false)
      expect(pressEscape(el)).toBe(false)
    })

    it('should stay open on every Escape when keyboard is false', async () => {
      const { el, dialog } = setup(undefined, { keyboard: false })
      await dialog.show()
      ;(document.activeElement as HTMLElement).blur()

      expect(pressEscape(el)).toBe(true)
      expect(pressEscape(el)).toBe(true)
      expect(dialog._isShown).toBe(true)
      expect(el.contains(document.activeElement)).toBe(true)
    })

    it('should leave Escape to a popup or a dialog inside it', async () => {
      const { el, dialog } = setup(createDialogHTML().replace('<p>Content</p>', '<input><dialog open><button id="inner">Inner</button></dialog>'))
      await dialog.show()
      const field = el.querySelector('input')!
      field.addEventListener('keydown', (event) => event.preventDefault())

      pressEscape(field)
      expect(pressEscape(el.querySelector('#inner')!)).toBe(false)
      expect(dialog._isShown).toBe(true)
    })

    it('should ignore the cancel event of a file input inside it', async () => {
      const { el, dialog } = setup(createDialogHTML().replace('<p>Content</p>', '<input type="file">'))
      await dialog.show()

      dispatchCancel(el.querySelector('input')!)

      expect(dialog._isShown).toBe(true)
    })

    it('should leave a dialog opened without the plugin alone', async () => {
      const { el, dialog } = setup()
      el.show()

      await dialog.show()
      expect(dialog._isShown).toBe(false)

      dispatchCancel(el)
      expect(el.open).toBe(true)
    })

    it('should keep the page locked until the last dialog is gone', async () => {
      fixtureEl.innerHTML = createDialogHTML() + createDialogHTML()
      const [first, second] = Array.from(fixtureEl.querySelectorAll('.dialog'), (el) => new Dialog(el as HTMLElement))

      await first!.show()
      await second!.show()
      await first!.hide()
      expect(document.documentElement.classList.contains('dialog-open')).toBe(true)
      expect(document.body.style.overflow).toBe('hidden')

      await second!.hide()
      expect(document.documentElement.classList.contains('dialog-open')).toBe(false)
      expect(document.body.style.overflow).toBe('')
    })

    it('should ignore an inline open dialog when it locks the page', async () => {
      const { dialog } = setup(createDialogHTML() + '<dialog class="dialog" open></dialog>')

      await dialog.show()
      expect(document.body.style.overflow).toBe('hidden')

      await dialog.hide()
      expect(document.body.style.overflow).toBe('')
    })
  })

  describe('data-api trigger', () => {
    const click = (selector: string): MouseEvent => {
      const event = new MouseEvent('click', { bubbles: true, cancelable: true })
      fixtureEl.querySelector(selector)!.dispatchEvent(event)
      return event
    }

    it('should stay open when the trigger inside it targets it', () => {
      fixtureEl.innerHTML = '<dialog class="dialog" id="self"><button data-bs-toggle="dialog" data-bs-target="#self">Close</button></dialog>'
      const dialog = new Dialog(fixtureEl.querySelector<HTMLElement>('#self')!)

      void dialog.show()
      click('button')

      expect(dialog._isShown).toBe(true)
    })

    it('should not follow a link trigger', () => {
      fixtureEl.innerHTML = '<a href="#linked" data-bs-toggle="dialog">Open</a><dialog class="dialog" id="linked"></dialog>'

      expect(click('a').defaultPrevented).toBe(true)
      expect(Dialog.getInstance(fixtureEl.querySelector('#linked')!)).not.toBeNull()
    })

    it('should ignore a trigger without a target', () => {
      fixtureEl.innerHTML = '<button data-bs-toggle="dialog" data-bs-target="#missing">Open</button>'

      expect(() => click('button')).not.toThrow()
    })
  })

  describe('swap', () => {
    const setup = async (target = 'class="dialog"') => {
      fixtureEl.innerHTML = `
        <button type="button" id="opener" data-bs-toggle="dialog" data-bs-target="#first">Open</button>
        <dialog class="dialog" id="first"><button type="button" id="next" data-bs-toggle="dialog" data-bs-target="#second">Next</button></dialog>
        <dialog ${target} id="second"><button type="button" id="inside" data-bs-dismiss="dialog">Close</button></dialog>`
      const opener = fixtureEl.querySelector<HTMLElement>('#opener')!
      const firstEl = fixtureEl.querySelector<HTMLDialogElement>('#first')!
      const secondEl = fixtureEl.querySelector<HTMLDialogElement>('#second')!
      const events: string[] = []

      for (const el of [firstEl, secondEl]) {
        for (const name of ['show', 'shown', 'hide', 'hidden']) {
          el.addEventListener(`${name}.bs.dialog`, () => events.push(`${el.id} ${name}`))
        }
      }

      const shown = once(firstEl, 'shown')
      opener.focus()
      opener.click()
      await shown
      events.length = 0

      return { opener, next: fixtureEl.querySelector<HTMLElement>('#next')!, firstEl, secondEl, events }
    }

    const once = (el: Element, name: string) => new Promise<void>((resolve) => el.addEventListener(`${name}.bs.dialog`, () => resolve(), { once: true }))

    it('should open the new dialog and close the old one in the same task', async () => {
      const { next, firstEl, secondEl, events } = await setup()
      const shown = once(secondEl, 'shown')

      next.click()

      expect(firstEl.open).toBe(false)
      expect(secondEl.open).toBe(true)
      expect(secondEl.classList.contains('dialog-swap-in')).toBe(true)
      expect(secondEl.contains(document.activeElement)).toBe(true)

      await shown
      await Promise.resolve()
      await Promise.resolve()

      expect(events).toEqual(['second show', 'first hide', 'first hidden', 'second shown'])
      expect(secondEl.classList.contains('dialog-swap-in')).toBe(false)
      expect(document.documentElement.classList.contains('dialog-open')).toBe(true)
      expect(document.body.style.overflow).toBe('hidden')
    })

    it('should give the focus back to the trigger of the first dialog', async () => {
      const { opener, next, secondEl } = await setup()
      const shown = once(secondEl, 'shown')
      next.click()
      await shown

      await Dialog.getInstance(secondEl)!.hide()

      expect(document.activeElement).toBe(opener)
      expect(document.body.style.overflow).toBe('')
    })

    it.each([
      ['show', '#second'],
      ['hide', '#first'],
    ])('should keep the first dialog when %s is prevented', async (name, selector) => {
      const { next, firstEl, secondEl } = await setup()
      fixtureEl.querySelector(selector)!.addEventListener(`${name}.bs.dialog`, (event) => event.preventDefault())

      next.click()

      expect(firstEl.open).toBe(true)
      expect(secondEl.open).toBe(false)
      expect(Dialog.getInstance(secondEl)!._isShown).toBe(false)
    })

    it('should close the whole stack under the trigger', async () => {
      const { firstEl, secondEl } = await setup('class="dialog" data-bs-stacked="true"')
      fixtureEl.insertAdjacentHTML('beforeend', '<dialog class="dialog" id="third"></dialog>')
      const inside = fixtureEl.querySelector<HTMLElement>('#inside')!
      const shown = once(secondEl, 'shown')
      fixtureEl.querySelector<HTMLElement>('#next')!.click()
      await shown
      expect(firstEl.open).toBe(true)

      inside.removeAttribute('data-bs-dismiss')
      inside.setAttribute('data-bs-toggle', 'dialog')
      inside.setAttribute('data-bs-target', '#third')
      const third = fixtureEl.querySelector<HTMLDialogElement>('#third')!
      const thirdShown = once(third, 'shown')
      inside.click()
      await thirdShown

      expect([firstEl.open, secondEl.open, third.open]).toEqual([false, false, true])
    })
  })

  describe('options on the trigger', () => {
    it('should read the options from the trigger', () => {
      fixtureEl.innerHTML = `<button type="button" data-bs-toggle="dialog" data-bs-target="#target" data-bs-backdrop="static" data-tblr-keyboard="false">Open</button>${createDialogHTML().replace('class="dialog"', 'class="dialog" id="target"')}`

      fixtureEl.querySelector('button')!.click()

      const { _config: config } = Dialog.getInstance(fixtureEl.querySelector<HTMLElement>('#target')!)!
      expect(config.backdrop).toBe('static')
      expect(config.keyboard).toBe(false)
    })
  })

  describe('interrupted opening', () => {
    it('should hide while the opening transition runs, without shown', async () => {
      fixtureEl.innerHTML = createDialogHTML()
      const el = fixtureEl.querySelector<HTMLDialogElement>('.dialog')!
      el.style.transition = 'opacity 0.05s'
      const dialog = new Dialog(el)
      const shown = vi.fn()
      el.addEventListener('shown.bs.dialog', shown)

      const showing = dialog.show()
      await dialog.hide()
      await showing

      expect(el.open).toBe(false)
      expect(shown).not.toHaveBeenCalled()
      expect(document.body.style.overflow).toBe('')
    })
  })

  describe('without a backdrop', () => {
    it('should mark the dialog while it is open', async () => {
      fixtureEl.innerHTML = createDialogHTML()
      const el = fixtureEl.querySelector<HTMLDialogElement>('.dialog')!
      const dialog = new Dialog(el, { backdrop: false })

      await dialog.show()
      expect(el.classList.contains('dialog-no-backdrop')).toBe(true)

      await dialog.hide()
      expect(el.classList.contains('dialog-no-backdrop')).toBe(false)
    })
  })

  describe('click on the edge', () => {
    const press = (el: Element, type: string, { x, y }: { x: number; y: number }) => el.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: x, clientY: y }))

    it('should tell the backdrop from the border and the padding of the panel', async () => {
      fixtureEl.innerHTML = createDialogHTML()
      const el = fixtureEl.querySelector<HTMLDialogElement>('.dialog')!
      const dialog = new Dialog(el)
      await dialog.show()
      const { left, top } = el.getBoundingClientRect()
      const inside = { x: left + 1, y: top + 1 }
      const outside = { x: left - 5, y: top - 5 }

      for (const [from, to] of [
        [inside, inside],
        [inside, outside],
        [outside, inside],
      ] as const) {
        press(el, 'mousedown', from)
        press(el, 'click', to)
        expect(dialog._isShown).toBe(true)
      }

      press(el, 'mousedown', outside)
      press(el, 'click', outside)
      expect(dialog._isShown).toBe(false)
    })
  })

  describe('overflow', () => {
    it('should follow the height of the content', async () => {
      fixtureEl.innerHTML = createDialogHTML()
      const el = fixtureEl.querySelector<HTMLDialogElement>('.dialog')!
      el.style.maxHeight = '300px'
      const body = el.querySelector<HTMLElement>('.dialog-body')!
      const isOverflowing = () => el.classList.contains('dialog-overflowing')
      const dialog = new Dialog(el)

      body.style.height = '1000px'
      await dialog.show()
      expect(isOverflowing()).toBe(true)

      body.style.height = '50px'
      await vi.waitFor(() => expect(isOverflowing()).toBe(false))

      // A menu that reaches past the edge does not make the dialog scroll
      el.insertAdjacentHTML('beforeend', '<div style="position: absolute; top: 0; height: 900px">Menu</div>')
      dialog.handleUpdate()
      expect(isOverflowing()).toBe(false)

      body.style.height = '1000px'
      await vi.waitFor(() => expect(isOverflowing()).toBe(true))

      await dialog.hide()
      expect(isOverflowing()).toBe(false)
    })
  })

  describe('opened by the browser', () => {
    it('should close from a dismiss button and fire the events', async () => {
      fixtureEl.innerHTML = createDialogHTML()
      const el = fixtureEl.querySelector<HTMLDialogElement>('.dialog')!
      const events: string[] = []
      for (const name of ['hide', 'hidden']) {
        el.addEventListener(`${name}.bs.dialog`, () => events.push(name))
      }

      el.showModal()
      el.querySelector<HTMLElement>('.btn-close')!.click()

      await vi.waitFor(() => expect(events).toEqual(['hide', 'hidden']))
      expect(el.open).toBe(false)
    })
  })

  describe('toasts', () => {
    it('should hide the toasts inside it', async () => {
      fixtureEl.innerHTML = createDialogHTML().replace('<p>Content</p>', '<div class="toast" data-bs-autohide="false"></div>')
      const el = fixtureEl.querySelector<HTMLDialogElement>('.dialog')!
      const toastEl = fixtureEl.querySelector<HTMLElement>('.toast')!
      const dialog = new Dialog(el)
      await dialog.show()
      await new Toast(toastEl).show()

      await dialog.hide()

      await vi.waitFor(() => expect(toastEl.classList.contains('show')).toBe(false))
    })
  })

  describe('dispose of an open dialog', () => {
    const shown = (el: Element, dialog: Dialog): Promise<void> =>
      new Promise((resolve) => {
        el.addEventListener('shown.bs.dialog', () => resolve(), { once: true })
        void dialog.show()
      })
    const isLocked = (): boolean => document.documentElement.classList.contains('dialog-open') && document.body.style.overflow === 'hidden'
    const isFree = (): boolean => !document.documentElement.classList.contains('dialog-open') && document.body.style.overflow === ''

    it('should unlock the page', async () => {
      fixtureEl.innerHTML = createDialogHTML()
      const el = fixtureEl.querySelector('.dialog')!
      const dialog = new Dialog(el)
      await shown(el, dialog)
      expect(isLocked()).toBe(true)

      dialog.dispose()

      expect(isFree()).toBe(true)
    })

    it('should unlock the page while the dialog is closing', async () => {
      fixtureEl.innerHTML = createDialogHTML()
      const el = fixtureEl.querySelector<HTMLElement>('.dialog')!
      el.classList.add('fade')
      el.style.transition = 'opacity 50ms'
      const dialog = new Dialog(el)
      await shown(el, dialog)

      void dialog.hide()
      dialog.dispose()

      expect(isFree()).toBe(true)
    })

    it('should not unlock the page for another dialog', async () => {
      fixtureEl.innerHTML = createDialogHTML() + createDialogHTML()
      const [first, second] = fixtureEl.querySelectorAll('.dialog')
      const closed = new Dialog(first)
      const open = new Dialog(second)
      await shown(second, open)

      closed.dispose()
      expect(isLocked()).toBe(true)

      open.dispose()
      expect(isFree()).toBe(true)
    })

    it('should keep the page locked for a dialog stacked on it', async () => {
      fixtureEl.innerHTML = createDialogHTML() + createDialogHTML()
      const [parentEl, childEl] = fixtureEl.querySelectorAll('.dialog')
      const parent = new Dialog(parentEl)
      const child = new Dialog(childEl, { stacked: true })
      await shown(parentEl, parent)
      await shown(childEl, child)

      parent.dispose()
      expect(isLocked()).toBe(true)

      await child.hide()
      expect(isFree()).toBe(true)
      child.dispose()
    })

    it('should put a dialog stacked on it on the dialog below', async () => {
      fixtureEl.innerHTML = createDialogHTML() + createDialogHTML() + createDialogHTML()
      const [bottomEl, middleEl, topEl] = fixtureEl.querySelectorAll('.dialog')
      const bottom = new Dialog(bottomEl)
      const middle = new Dialog(middleEl, { stacked: true })
      const top = new Dialog(topEl, { stacked: true })
      await shown(bottomEl, bottom)
      await shown(middleEl, middle)
      await shown(topEl, top)

      middle.dispose()
      expect(isLocked()).toBe(true)
      expect(bottomEl.classList.contains('dialog-stacked')).toBe(true)

      await top.hide()
      expect(bottomEl.classList.contains('dialog-stacked')).toBe(false)
      expect(isLocked()).toBe(true)
      bottom.dispose()
      expect(isFree()).toBe(true)
    })

    it('should go back to the parent when a stacked dialog is disposed', async () => {
      fixtureEl.innerHTML = createDialogHTML() + createDialogHTML()
      const [parentEl, childEl] = fixtureEl.querySelectorAll('.dialog')
      const parent = new Dialog(parentEl)
      const child = new Dialog(childEl, { stacked: true })
      await shown(parentEl, parent)
      await shown(childEl, child)

      child.dispose()

      expect(isLocked()).toBe(true)
      expect(parentEl.classList.contains('dialog-stacked')).toBe(false)
      expect((parentEl as HTMLDialogElement).open).toBe(true)
      parent.dispose()
    })
  })
  describe('non-modal', () => {
    const pressEscape = (target: Element) => {
      const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
      target.dispatchEvent(event)

      return event
    }

    it('should have the modal option on by default', () => {
      expect(Dialog.Default.modal).toBe(true)
      expect(Dialog.DefaultType.modal).toBe('boolean')
    })

    it('should open with show() when modal is false: no top layer and no page lock', async () => {
      fixtureEl.innerHTML = createDialogHTML()
      const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
      const dialog = new Dialog(dialogEl, { modal: false })

      await dialog.show()

      expect(dialogEl.open).toBe(true)
      expect(dialogEl.matches(':modal')).toBe(false)
      expect(dialogEl.classList.contains('dialog-nonmodal')).toBe(true)
      expect(document.documentElement.classList.contains('dialog-open')).toBe(false)
      expect(document.body.style.overflow).toBe('')
    })

    it('should still open with showModal() by default, without the class', async () => {
      fixtureEl.innerHTML = createDialogHTML()
      const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
      const dialog = new Dialog(dialogEl)

      await dialog.show()

      expect(dialogEl.matches(':modal')).toBe(true)
      expect(dialogEl.classList.contains('dialog-nonmodal')).toBe(false)
      expect(document.documentElement.classList.contains('dialog-open')).toBe(true)

      await dialog.hide()
    })

    it('should remove the class on hide and fire the same events', async () => {
      fixtureEl.innerHTML = createDialogHTML()
      const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
      const dialog = new Dialog(dialogEl, { modal: false })
      const events: string[] = []

      for (const name of ['show', 'shown', 'hide', 'hidden']) {
        dialogEl.addEventListener(`${name}.bs.dialog`, () => events.push(name))
      }

      await dialog.show()
      await dialog.hide()

      expect(dialogEl.open).toBe(false)
      expect(dialogEl.classList.contains('dialog-nonmodal')).toBe(false)
      expect(events).toEqual(['show', 'shown', 'hide', 'hidden'])
    })

    it('should read data-bs-modal="false" and data-tblr-modal="false"', async () => {
      fixtureEl.innerHTML = createDialogHTML().replace('class="dialog"', 'class="dialog" data-bs-modal="false"') + createDialogHTML().replace('class="dialog"', 'class="dialog" data-tblr-modal="false"')

      for (const dialogEl of fixtureEl.querySelectorAll<HTMLDialogElement>('.dialog')) {
        const dialog = new Dialog(dialogEl)

        await dialog.show()

        expect(dialogEl.matches(':modal')).toBe(false)
        expect(dialogEl.classList.contains('dialog-nonmodal')).toBe(true)
      }
    })

    it('should open from a data-bs-toggle trigger and give the focus back to it', async () => {
      fixtureEl.innerHTML = '<button type="button" data-bs-toggle="dialog" data-bs-target="#nonModal">Open</button>' + createDialogHTML().replace('class="dialog"', 'class="dialog" id="nonModal" data-bs-modal="false"')
      const trigger = fixtureEl.querySelector('button')!
      const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
      const shown = new Promise((resolve) => dialogEl.addEventListener('shown.bs.dialog', resolve, { once: true }))

      trigger.focus()
      trigger.click()
      await shown

      expect(dialogEl.matches(':modal')).toBe(false)
      expect(dialogEl.contains(document.activeElement)).toBe(true)

      await Dialog.getInstance(dialogEl)!.hide()

      expect(document.activeElement).toBe(trigger)
    })

    it('should close on Escape when the focus is inside', async () => {
      fixtureEl.innerHTML = createDialogHTML()
      const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
      const dialog = new Dialog(dialogEl, { modal: false })
      const hidden = new Promise((resolve) => dialogEl.addEventListener('hidden.bs.dialog', resolve, { once: true }))

      await dialog.show()
      const event = pressEscape(dialogEl.querySelector('.btn-close')!)
      await hidden

      expect(event.defaultPrevented).toBe(true)
      expect(dialogEl.open).toBe(false)
    })

    it('should stay open on Escape with keyboard off, without the static transition', async () => {
      fixtureEl.innerHTML = createDialogHTML()
      const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
      const dialog = new Dialog(dialogEl, { modal: false, keyboard: false })
      const onHidePrevented = vi.fn()
      dialogEl.addEventListener('hidePrevented.bs.dialog', onHidePrevented)

      await dialog.show()
      pressEscape(dialogEl.querySelector('.btn-close')!)

      expect(dialogEl.open).toBe(true)
      expect(dialogEl.classList.contains('dialog-static')).toBe(false)
      expect(onHidePrevented).not.toHaveBeenCalled()
    })

    it('should not hide on a click that has the dialog as its target', async () => {
      fixtureEl.innerHTML = createDialogHTML()
      const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
      const dialog = new Dialog(dialogEl, { modal: false })

      await dialog.show()
      clickDialog(dialogEl)
      await new Promise((resolve) => setTimeout(resolve, 30))

      expect(dialogEl.open).toBe(true)
    })

    it('should not count as an open dialog: a dialog next to it locks and unlocks the page', async () => {
      fixtureEl.innerHTML = createDialogHTML() + createDialogHTML()
      const [nonModalEl, dialogEl] = fixtureEl.querySelectorAll<HTMLDialogElement>('.dialog')
      const nonModal = new Dialog(nonModalEl, { modal: false })
      const dialog = new Dialog(dialogEl)

      await nonModal.show()
      await dialog.show()

      expect(document.documentElement.classList.contains('dialog-open')).toBe(true)
      expect(document.body.style.overflow).toBe('hidden')

      await dialog.hide()

      expect(document.documentElement.classList.contains('dialog-open')).toBe(false)
      expect(document.body.style.overflow).toBe('')
      expect(nonModalEl.open).toBe(true)
    })

    it('should keep the page locked when it closes while a dialog is open', async () => {
      fixtureEl.innerHTML = createDialogHTML() + createDialogHTML()
      const [nonModalEl, dialogEl] = fixtureEl.querySelectorAll<HTMLDialogElement>('.dialog')
      const nonModal = new Dialog(nonModalEl, { modal: false })
      const dialog = new Dialog(dialogEl)

      await nonModal.show()
      await dialog.show()
      await nonModal.hide()

      expect(document.documentElement.classList.contains('dialog-open')).toBe(true)

      await dialog.hide()
    })

    it('should not be the parent of a stacked dialog', async () => {
      fixtureEl.innerHTML = createDialogHTML() + createDialogHTML()
      const [nonModalEl, dialogEl] = fixtureEl.querySelectorAll<HTMLDialogElement>('.dialog')
      const nonModal = new Dialog(nonModalEl, { modal: false })
      const dialog = new Dialog(dialogEl, { stacked: true })

      await nonModal.show()
      await dialog.show()

      expect(dialog._parent).toBeNull()
      expect(nonModalEl.classList.contains('dialog-stacked')).toBe(false)

      await dialog.hide()
    })

    it('should clean up when it is disposed while open', async () => {
      fixtureEl.innerHTML = createDialogHTML()
      const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
      const dialog = new Dialog(dialogEl, { modal: false })

      await dialog.show()
      dialog.dispose()

      expect(dialogEl.open).toBe(false)
      expect(dialogEl.classList.contains('dialog-nonmodal')).toBe(false)
    })
  })

  describe('dialog-instant', () => {
    it('should not be animated with dialog-instant, ', () => {
      fixtureEl.innerHTML = '<dialog class="dialog dialog-instant"></dialog>'
      const dialog = new Dialog(fixtureEl.querySelector<HTMLElement>('.dialog')!)

      expect(dialog._isAnimated()).toBe(false)
    })

    it('should show and hide in the same task', () => {
      fixtureEl.innerHTML = createDialogHTML().replace('class="dialog"', 'class="dialog dialog-instant"')
      const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
      const dialog = new Dialog(dialogEl)
      const events: string[] = []

      for (const name of ['shown', 'hidden']) {
        dialogEl.addEventListener(`${name}.bs.dialog`, () => events.push(name))
      }

      dialog.show()
      expect(events).toEqual(['shown'])
      expect(dialogEl.open).toBe(true)

      dialog.hide()
      expect(events).toEqual(['shown', 'hidden'])
      expect(dialogEl.open).toBe(false)
    })
  })

  describe('cancel event', () => {
    it('should fire cancel.bs.dialog before hide when Escape closes the dialog', async () => {
      fixtureEl.innerHTML = createDialogHTML()
      const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
      const dialog = new Dialog(dialogEl)
      const events: string[] = []

      for (const name of ['cancel', 'hide', 'hidden']) {
        dialogEl.addEventListener(`${name}.bs.dialog`, () => events.push(name))
      }

      await dialog.show()
      const hidden = new Promise((resolve) => dialogEl.addEventListener('hidden.bs.dialog', resolve, { once: true }))
      dispatchCancel(dialogEl)
      await hidden

      expect(events).toEqual(['cancel', 'hide', 'hidden'])
    })

    it('should not fire it when keyboard is off', async () => {
      fixtureEl.innerHTML = createDialogHTML()
      const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
      const dialog = new Dialog(dialogEl, { keyboard: false })
      const onCancel = vi.fn()
      dialogEl.addEventListener('cancel.bs.dialog', onCancel)

      await dialog.show()
      dispatchCancel(dialogEl)

      expect(onCancel).not.toHaveBeenCalled()

      await dialog.hide()
    })

    it('should not fire it for hide(), a dismiss button or a backdrop click', async () => {
      fixtureEl.innerHTML = createDialogHTML()
      const dialogEl = fixtureEl.querySelector('.dialog')! as HTMLDialogElement
      const dialog = new Dialog(dialogEl)
      const onCancel = vi.fn()
      dialogEl.addEventListener('cancel.bs.dialog', onCancel)
      const hidden = () => new Promise((resolve) => dialogEl.addEventListener('hidden.bs.dialog', resolve, { once: true }))

      await dialog.show()
      await dialog.hide()

      await dialog.show()
      let done = hidden()
      dialogEl.querySelector<HTMLElement>('.btn-close')!.click()
      await done

      await dialog.show()
      done = hidden()
      clickDialog(dialogEl)
      await done

      expect(onCancel).not.toHaveBeenCalled()
    })
  })
})
