import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import Modal from '../../src/bootstrap/modal'
import { clearFixture, getFixture } from '../helpers/fixture'

describe('Modal', () => {
  let fixtureEl: HTMLElement

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  afterEach(() => {
    clearFixture()
    vi.restoreAllMocks()
    document.body.classList.remove('modal-open')
    document.body.style.overflow = ''
    document.body.style.paddingRight = ''
  })

  const createModalHTML = () =>
    [
      '<dialog class="modal">',
      '  <div class="modal-dialog">',
      '    <div class="modal-content">',
      '      <div class="modal-header">',
      '        <h5 class="modal-title">Modal</h5>',
      '        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>',
      '      </div>',
      '      <div class="modal-body"><p>Content</p></div>',
      '    </div>',
      '  </div>',
      '</dialog>',
    ].join('')

  const clickDialog = (element: Element) => {
    element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  }

  const dispatchCancel = (element: Element) => element.dispatchEvent(new Event('cancel', { cancelable: true, bubbles: true }))

  describe('VERSION', () => {
    it('should return plugin version', () => {
      expect(typeof Modal.VERSION).toBe('string')
    })
  })

  describe('Default', () => {
    it('should return plugin default config', () => {
      expect(Modal.Default).toBeDefined()
      expect(Modal.Default.backdrop).toBe(true)
      expect(Modal.Default.keyboard).toBe(true)
    })
  })

  describe('DefaultType', () => {
    it('should return plugin default type config', () => {
      expect(Modal.DefaultType).toBeDefined()
      expect(Modal.DefaultType.backdrop).toBe('(boolean|string)')
    })
  })

  describe('NAME', () => {
    it('should return plugin name', () => {
      expect(Modal.NAME).toBe('modal')
    })
  })

  describe('constructor', () => {
    it('should create modal instance', () => {
      fixtureEl.innerHTML = createModalHTML()
      const modalEl = fixtureEl.querySelector('.modal')!
      const modal = new Modal(modalEl)

      expect(modal).toBeInstanceOf(Modal)
      expect(Modal.getInstance(modalEl)).toBe(modal)
    })

    it('should find dialog element', () => {
      fixtureEl.innerHTML = createModalHTML()
      const modalEl = fixtureEl.querySelector('.modal')!
      const modal = new Modal(modalEl)

      expect(modal._dialog).not.toBeNull()
    })
  })

  describe('toggle', () => {
    it('should show when hidden', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createModalHTML()
        const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
        const modal = new Modal(modalEl)

        modalEl.addEventListener('shown.bs.modal', () => {
          expect(modalEl.open).toBe(true)
          resolve()
        })

        modal.toggle()
      })
    })

    it('should hide when shown', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createModalHTML()
        const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
        const modal = new Modal(modalEl)

        modalEl.addEventListener('shown.bs.modal', () => {
          modalEl.addEventListener('hidden.bs.modal', () => {
            expect(modalEl.open).toBe(false)
            resolve()
          })

          modal.toggle()
        })

        modal.show()
      })
    })
  })

  describe('show', () => {
    it('should show modal', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createModalHTML()
        const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
        const modal = new Modal(modalEl)

        modalEl.addEventListener('shown.bs.modal', () => {
          expect(modalEl.open).toBe(true)
          expect(modalEl.classList.contains('show')).toBe(true)
          expect(document.body.classList.contains('modal-open')).toBe(true)
          resolve()
        })

        modal.show()
      })
    })

    it('should not show if already shown', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createModalHTML()
        const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
        const modal = new Modal(modalEl)

        modalEl.addEventListener('shown.bs.modal', () => {
          modal.show()
          setTimeout(() => {
            expect(modalEl.open).toBe(true)
            resolve()
          }, 30)
        })

        modal.show()
      })
    })

    it('should not show if show event is prevented', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createModalHTML()
        const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
        const modal = new Modal(modalEl)

        modalEl.addEventListener('show.bs.modal', (event) => {
          event.preventDefault()
          setTimeout(() => {
            expect(modalEl.open).toBe(false)
            resolve()
          }, 30)
        })

        modal.show()
      })
    })

    it('should pass relatedTarget in show event', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createModalHTML() + '<button id="trigger">Open</button>'
        const modalEl = fixtureEl.querySelector('.modal')!
        const trigger = fixtureEl.querySelector('#trigger') as HTMLElement
        const modal = new Modal(modalEl)

        modalEl.addEventListener('show.bs.modal', (event: any) => {
          expect(event.relatedTarget).toBe(trigger)
          resolve()
        })

        modal.show(trigger)
      })
    })
  })

  describe('return focus', () => {
    const open = (trigger: HTMLElement, el: Element, instance: Modal, via: 'active' | 'related') =>
      new Promise<void>((resolve) => {
        el.addEventListener('shown.bs.modal', () => resolve(), { once: true })
        trigger.focus()
        instance.show(via === 'related' ? trigger : undefined)
      })

    const close = (el: Element, instance: Modal) =>
      new Promise<void>((resolve) => {
        el.addEventListener('hidden.bs.modal', () => resolve(), { once: true })
        instance.hide()
      })

    const setup = () => {
      fixtureEl.innerHTML = `<button id="trigger">Open</button><button id="other">Other</button>${createModalHTML()}`
      const el = fixtureEl.querySelector('.modal')!
      return {
        el,
        instance: new Modal(el),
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
      el.addEventListener('hidden.bs.modal', () => other.focus(), { once: true })
      await close(el, instance)

      expect(document.activeElement).toBe(other)
    })

    it('should focus a previously focused SVG element on hide', async () => {
      const { el, instance } = setup()
      fixtureEl.insertAdjacentHTML('afterbegin', '<svg id="svg-trigger" tabindex="0" width="16" height="16"><rect width="16" height="16" /></svg>')
      const svg = fixtureEl.querySelector<SVGSVGElement>('#svg-trigger')!

      await new Promise<void>((resolve) => {
        el.addEventListener('shown.bs.modal', () => resolve(), { once: true })
        svg.focus()
        instance.show()
      })
      await close(el, instance)

      expect(document.activeElement).toBe(svg)
    })

    it('should restore focus when a hidden listener disposes the instance', async () => {
      const { el, instance, trigger } = setup()

      await open(trigger, el, instance, 'active')
      el.addEventListener('hidden.bs.modal', () => instance.dispose(), { once: true })
      await close(el, instance)

      expect(document.activeElement).toBe(trigger)
    })

    it('should not restore focus when a hidden listener opens a new instance', async () => {
      const { el, instance, trigger, other } = setup()
      const focusTrigger = vi.spyOn(trigger, 'focus')
      let replacement: Modal | undefined

      await open(trigger, el, instance, 'active')
      const reopened = new Promise<void>((resolve) => {
        el.addEventListener('shown.bs.modal', () => resolve(), { once: true })
      })
      el.addEventListener(
        'hidden.bs.modal',
        () => {
          instance.dispose()
          replacement = new Modal(el)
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
        el.addEventListener('shown.bs.modal', () => resolve(), { once: true })
      })
      el.addEventListener('hidden.bs.modal', () => instance.show(other), { once: true })
      await close(el, instance)
      await reopened
      await close(el, instance)

      expect(document.activeElement).toBe(other)
    })

    it('should unwrap a jQuery trigger', async () => {
      const { el, instance, trigger } = setup()

      await new Promise<void>((resolve) => {
        el.addEventListener('shown.bs.modal', () => resolve(), { once: true })
        instance.show({ jquery: '3.7.1', 0: trigger, length: 1 } as never)
      })
      await close(el, instance)

      expect(document.activeElement).toBe(trigger)
    })

    it('should ignore the modal itself as the trigger', async () => {
      const { el, instance, trigger } = setup()

      await new Promise<void>((resolve) => {
        el.addEventListener('shown.bs.modal', () => resolve(), { once: true })
        trigger.focus()
        instance.show(el as HTMLElement)
      })
      await close(el, instance)

      expect(document.activeElement).toBe(trigger)
    })

    it('should focus the Data API trigger on hide', async () => {
      fixtureEl.innerHTML = `<button data-tblr-toggle="modal" data-tblr-target="#testModal">Open</button>${createModalHTML().replace('class="modal"', 'class="modal" id="testModal"')}`
      const el = fixtureEl.querySelector<HTMLElement>('#testModal')!
      const btn = fixtureEl.querySelector<HTMLElement>('[data-tblr-toggle="modal"]')!

      await new Promise<void>((resolve) => {
        el.addEventListener('shown.bs.modal', () => resolve(), { once: true })
        btn.click()
      })
      await close(el, Modal.getInstance(el) as Modal)

      expect(document.activeElement).toBe(btn)
    })
  })

  describe('hide', () => {
    it('should hide modal', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createModalHTML()
        const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
        const modal = new Modal(modalEl)

        modalEl.addEventListener('shown.bs.modal', () => {
          modal.hide()
        })

        modalEl.addEventListener('hidden.bs.modal', () => {
          expect(modalEl.open).toBe(false)
          expect(modalEl.classList.contains('show')).toBe(false)
          resolve()
        })

        modal.show()
      })
    })

    it('should not hide if not shown', () => {
      fixtureEl.innerHTML = createModalHTML()
      const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
      const modal = new Modal(modalEl)

      modal.hide()
      expect(modalEl.open).toBe(false)
    })

    it('should not hide if hide event is prevented', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createModalHTML()
        const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
        const modal = new Modal(modalEl)

        modalEl.addEventListener('shown.bs.modal', () => {
          modalEl.addEventListener('hide.bs.modal', (event) => {
            event.preventDefault()
            setTimeout(() => {
              expect(modalEl.open).toBe(true)
              resolve()
            }, 30)
          })

          modal.hide()
        })

        modal.show()
      })
    })
  })

  describe('dispose', () => {
    it('should dispose modal', () => {
      fixtureEl.innerHTML = createModalHTML()
      const modalEl = fixtureEl.querySelector('.modal')!
      const modal = new Modal(modalEl)

      modal.dispose()
      expect(Modal.getInstance(modalEl)).toBeNull()
    })

    it('should close the dialog and restore scroll when disposed while open', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createModalHTML()
        const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
        const modal = new Modal(modalEl)

        modalEl.addEventListener('shown.bs.modal', () => {
          modal.dispose()
          expect(modalEl.open).toBe(false)
          expect(document.body.classList.contains('modal-open')).toBe(false)
          expect(document.body.style.overflow).toBe('')
          resolve()
        })

        modal.show()
      })
    })
  })

  describe('handleUpdate', () => {
    it('should not throw', () => {
      fixtureEl.innerHTML = createModalHTML()
      const modalEl = fixtureEl.querySelector('.modal')!
      const modal = new Modal(modalEl)

      expect(() => modal.handleUpdate()).not.toThrow()
    })
  })

  describe('_isAnimated', () => {
    it('should return true when fade class is present', () => {
      fixtureEl.innerHTML = '<dialog class="modal fade"><div class="modal-dialog"></div></dialog>'
      const modalEl = fixtureEl.querySelector('.modal')!
      const modal = new Modal(modalEl)

      expect(modal._isAnimated()).toBe(true)
    })

    it('should return false without fade class', () => {
      fixtureEl.innerHTML = createModalHTML()
      const modalEl = fixtureEl.querySelector('.modal')!
      const modal = new Modal(modalEl)

      expect(modal._isAnimated()).toBe(false)
    })
  })

  describe('keyboard', () => {
    it('should close on native cancel (Escape) when keyboard is true', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createModalHTML()
        const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
        const modal = new Modal(modalEl, { keyboard: true })

        modalEl.addEventListener('shown.bs.modal', () => {
          modalEl.addEventListener('hidden.bs.modal', () => {
            expect(modalEl.open).toBe(false)
            resolve()
          })

          dispatchCancel(modalEl)
        })

        modal.show()
      })
    })

    it('should not close on cancel when keyboard is false', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createModalHTML()
        const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
        const modal = new Modal(modalEl, { keyboard: false })

        modalEl.addEventListener('shown.bs.modal', () => {
          dispatchCancel(modalEl)

          setTimeout(() => {
            expect(modalEl.open).toBe(true)
            resolve()
          }, 30)
        })

        modal.show()
      })
    })

    it('should always preventDefault on cancel so the browser never closes the dialog itself', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createModalHTML()
        const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
        const modal = new Modal(modalEl)

        modalEl.addEventListener('shown.bs.modal', () => {
          const cancelEvent = new Event('cancel', { cancelable: true, bubbles: true })
          modalEl.dispatchEvent(cancelEvent)

          expect(cancelEvent.defaultPrevented).toBe(true)
          resolve()
        })

        modal.show()
      })
    })
  })

  describe('native close', () => {
    it('should clean up show/modal-open state and fire hidden once when closed natively, bypassing hide()', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createModalHTML()
        const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
        const modal = new Modal(modalEl)

        let hiddenCount = 0
        modalEl.addEventListener('hidden.bs.modal', () => {
          hiddenCount += 1
        })

        modalEl.addEventListener('shown.bs.modal', () => {
          modalEl.close()

          setTimeout(() => {
            expect(modalEl.classList.contains('show')).toBe(false)
            expect(document.body.classList.contains('modal-open')).toBe(false)
            expect(hiddenCount).toBe(1)
            resolve()
          }, 30)
        })

        modal.show()
      })
    })
  })

  describe('getInstance', () => {
    it('should return null if no instance', () => {
      expect(Modal.getInstance(fixtureEl)).toBeNull()
    })

    it('should return modal instance', () => {
      fixtureEl.innerHTML = createModalHTML()
      const modalEl = fixtureEl.querySelector('.modal')!
      const modal = new Modal(modalEl)

      expect(Modal.getInstance(modalEl)).toBe(modal)
    })
  })

  describe('getOrCreateInstance', () => {
    it('should return existing instance', () => {
      fixtureEl.innerHTML = createModalHTML()
      const modalEl = fixtureEl.querySelector('.modal')!
      const modal = new Modal(modalEl)

      expect(Modal.getOrCreateInstance(modalEl)).toBe(modal)
    })

    it('should create new instance', () => {
      fixtureEl.innerHTML = createModalHTML()
      const modalEl = fixtureEl.querySelector('.modal')!

      expect(Modal.getInstance(modalEl)).toBeNull()
      expect(Modal.getOrCreateInstance(modalEl)).toBeInstanceOf(Modal)
    })
  })

  describe('_triggerBackdropTransition', () => {
    it('should add and remove modal-static class', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createModalHTML()
        const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
        const modal = new Modal(modalEl, { keyboard: false })

        modalEl.addEventListener('shown.bs.modal', () => {
          modalEl.addEventListener('hidePrevented.bs.modal', () => {
            setTimeout(() => {
              expect(modalEl.classList.contains('modal-static')).toBe(false)
              resolve()
            }, 30)
          })

          dispatchCancel(modalEl)
          expect(modalEl.classList.contains('modal-static')).toBe(true)
        })

        modal.show()
      })
    })

    it('should not transition if hidePrevented is prevented', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createModalHTML()
        const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
        const modal = new Modal(modalEl, { keyboard: false })

        modalEl.addEventListener('shown.bs.modal', () => {
          modalEl.addEventListener('hidePrevented.bs.modal', (event) => {
            event.preventDefault()
            setTimeout(() => {
              expect(modalEl.open).toBe(true)
              expect(modalEl.classList.contains('modal-static')).toBe(false)
              resolve()
            }, 30)
          })

          dispatchCancel(modalEl)
        })

        modal.show()
      })
    })
  })

  describe('backdrop click', () => {
    it('should hide when the click targets the dialog itself (::backdrop click)', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createModalHTML()
        const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
        const modal = new Modal(modalEl, { backdrop: true })

        modalEl.addEventListener('shown.bs.modal', () => {
          modalEl.addEventListener('hidden.bs.modal', () => {
            expect(modalEl.open).toBe(false)
            resolve()
          })

          clickDialog(modalEl)
        })

        modal.show()
      })
    })

    it('should not hide when the click targets content inside the dialog', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createModalHTML()
        const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
        const content = modalEl.querySelector('.modal-content')!
        const modal = new Modal(modalEl)

        modalEl.addEventListener('shown.bs.modal', () => {
          clickDialog(content)

          setTimeout(() => {
            expect(modalEl.open).toBe(true)
            resolve()
          }, 50)
        })

        modal.show()
      })
    })

    it('should trigger backdrop transition with static backdrop', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createModalHTML()
        const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
        const modal = new Modal(modalEl, { backdrop: 'static' })

        modalEl.addEventListener('shown.bs.modal', () => {
          modalEl.addEventListener('hidePrevented.bs.modal', () => {
            expect(modalEl.open).toBe(true)
            resolve()
          })

          clickDialog(modalEl)
        })

        modal.show()
      })
    })

    it('should not hide when backdrop is false', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createModalHTML()
        const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
        const modal = new Modal(modalEl, { backdrop: false })

        modalEl.addEventListener('shown.bs.modal', () => {
          clickDialog(modalEl)

          setTimeout(() => {
            expect(modalEl.open).toBe(true)
            resolve()
          }, 30)
        })

        modal.show()
      })
    })
  })

  describe('show behavior', () => {
    it('should append to body if not already in DOM', () => {
      const modalEl = document.createElement('dialog')
      modalEl.classList.add('modal')
      modalEl.innerHTML = '<div class="modal-dialog"><div class="modal-content"></div></div>'

      const modal = new Modal(modalEl)

      return new Promise<void>((resolve) => {
        modalEl.addEventListener('shown.bs.modal', () => {
          expect(document.body.contains(modalEl)).toBe(true)
          modal.dispose()
          modalEl.remove()
          resolve()
        })

        modal.show()
      })
    })

    it('should scroll the modal and its body to top', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createModalHTML()
        const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
        const body = modalEl.querySelector('.modal-body') as HTMLElement
        const modal = new Modal(modalEl)

        modalEl.addEventListener('shown.bs.modal', () => {
          expect(modalEl.scrollTop).toBe(0)
          expect(body.scrollTop).toBe(0)
          resolve()
        })

        modal.show()
      })
    })
  })

  describe('stacked', () => {
    const createStackedHTML = () =>
      [
        '<dialog class="modal" id="parentModal">',
        '  <div class="modal-dialog"><div class="modal-content">',
        '    <button id="openChild" data-bs-toggle="modal" data-bs-target="#childModal">Open</button>',
        '    <button id="openOther" data-bs-toggle="modal" data-bs-target="#otherModal">Swap</button>',
        '  </div></div>',
        '</dialog>',
        '<dialog class="modal" id="childModal" data-bs-stacked="true">',
        '  <div class="modal-dialog"><div class="modal-content"><button data-bs-dismiss="modal">Close</button></div></div>',
        '</dialog>',
        '<dialog class="modal" id="otherModal">',
        '  <div class="modal-dialog"><div class="modal-content"></div></div>',
        '</dialog>',
      ].join('')

    const openStack = () =>
      new Promise<{ parentEl: HTMLElement; childEl: HTMLElement; parent: Modal; child: Modal }>((resolve) => {
        fixtureEl.innerHTML = createStackedHTML()

        const parentEl = fixtureEl.querySelector<HTMLElement>('#parentModal')!
        const childEl = fixtureEl.querySelector<HTMLElement>('#childModal')!
        const parent = new Modal(parentEl)

        parentEl.addEventListener('shown.bs.modal', () => {
          fixtureEl.querySelector<HTMLElement>('#openChild')!.click()
        })

        childEl.addEventListener('shown.bs.modal', () => {
          resolve({ parentEl, childEl, parent, child: Modal.getInstance(childEl) as Modal })
        })

        parent.show()
      })

    it('should have stacked disabled by default', () => {
      expect(Modal.Default.stacked).toBe(false)
    })

    it('should keep the open modal shown and mark it as stacked', async () => {
      const { parentEl, childEl, parent, child } = await openStack()

      expect(parent._isShown).toBe(true)
      expect(child._isShown).toBe(true)
      expect(parentEl.classList.contains('show')).toBe(true)
      expect(parentEl.classList.contains('modal-stacked')).toBe(true)
      expect(parentEl.matches(':modal')).toBe(true)
      expect(childEl.matches(':modal')).toBe(true)
    })

    it('should move focus to the stacked modal', async () => {
      const { childEl } = await openStack()

      expect(childEl.contains(document.activeElement)).toBe(true)
    })

    it('should stack a third modal on the top one', async () => {
      const { parent, child } = await openStack()
      const otherEl = fixtureEl.querySelector<HTMLElement>('#otherModal')!
      const other = new Modal(otherEl, { stacked: true })

      await other.show()
      expect(other._parent).toBe(child)

      await parent.hide()
      expect(other._isShown).toBe(false)
      expect(document.body.style.overflow).toBe('')
    })

    it('should return to the parent modal when the stacked modal is hidden', async () => {
      const { parentEl, childEl, parent, child } = await openStack()

      await new Promise<void>((resolve) => {
        childEl.addEventListener('hidden.bs.modal', () => resolve())
        child.hide()
      })

      expect(parent._isShown).toBe(true)
      expect(parentEl.classList.contains('modal-stacked')).toBe(false)
      expect(document.body.classList.contains('modal-open')).toBe(true)
      expect(document.body.style.overflow).toBe('hidden')
      expect(document.activeElement).toBe(fixtureEl.querySelector('#openChild'))
    })

    it('should hide the stacked modal when its parent is hidden', async () => {
      const { parentEl, childEl, parent, child } = await openStack()

      await new Promise<void>((resolve) => {
        let hidden = 0
        const onHidden = () => {
          hidden += 1
          if (hidden === 2) {
            resolve()
          }
        }

        parentEl.addEventListener('hidden.bs.modal', onHidden)
        childEl.addEventListener('hidden.bs.modal', onHidden)
        parent.hide()
      })

      expect(parent._isShown).toBe(false)
      expect(child._isShown).toBe(false)
      expect(document.body.classList.contains('modal-open')).toBe(false)
      expect(document.body.style.overflow).toBe('')
    })

    it('should still swap modals when the target is not stacked', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createStackedHTML()

        const parentEl = fixtureEl.querySelector<HTMLElement>('#parentModal')!
        const otherEl = fixtureEl.querySelector<HTMLElement>('#otherModal')!
        const parent = new Modal(parentEl)

        parentEl.addEventListener('shown.bs.modal', () => {
          fixtureEl.querySelector<HTMLElement>('#openOther')!.click()
          expect(parent._isShown).toBe(false)
        })

        otherEl.addEventListener('shown.bs.modal', () => {
          expect(parentEl.classList.contains('modal-stacked')).toBe(false)
          resolve()
        })

        parent.show()
      })
    })

    it('should open as a regular modal when no other modal is open', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createStackedHTML()

        const childEl = fixtureEl.querySelector<HTMLElement>('#childModal')!
        const child = new Modal(childEl)

        childEl.addEventListener('shown.bs.modal', () => {
          expect(child._parent).toBeNull()
          resolve()
        })

        child.show()
      })
    })
  })

  describe('data-tblr-toggle', () => {
    it('should open modal via data-tblr-toggle="modal"', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<button data-tblr-toggle="modal" data-bs-target="#testModal">Open</button>', '<dialog class="modal" id="testModal">', '  <div class="modal-dialog"><div class="modal-content"></div></div>', '</dialog>'].join('')

        const modalEl = fixtureEl.querySelector('#testModal')! as HTMLDialogElement
        const btn = fixtureEl.querySelector('[data-tblr-toggle="modal"]') as HTMLElement

        modalEl.addEventListener('shown.bs.modal', () => {
          expect(modalEl.open).toBe(true)
          resolve()
        })

        btn.click()
      })
    })

    it('should open modal via data-tblr-toggle with data-tblr-target', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<button data-tblr-toggle="modal" data-tblr-target="#testModal">Open</button>', '<dialog class="modal" id="testModal">', '  <div class="modal-dialog"><div class="modal-content"></div></div>', '</dialog>'].join('')

        const modalEl = fixtureEl.querySelector('#testModal')! as HTMLDialogElement
        const btn = fixtureEl.querySelector('[data-tblr-toggle="modal"]') as HTMLElement

        modalEl.addEventListener('shown.bs.modal', () => {
          expect(modalEl.open).toBe(true)
          resolve()
        })

        btn.click()
      })
    })
  })

  describe('data-tblr-dismiss', () => {
    it('should close modal via data-tblr-dismiss="modal"', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<dialog class="modal">', '  <div class="modal-dialog">', '    <div class="modal-content">', '      <button type="button" class="btn-close" data-tblr-dismiss="modal"></button>', '    </div>', '  </div>', '</dialog>'].join('')

        const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
        const dismissBtn = fixtureEl.querySelector('[data-tblr-dismiss="modal"]') as HTMLElement
        const modal = new Modal(modalEl)

        modalEl.addEventListener('shown.bs.modal', () => {
          dismissBtn.click()
        })

        modalEl.addEventListener('hidden.bs.modal', () => {
          expect(modalEl.open).toBe(false)
          resolve()
        })

        modal.show()
      })
    })
  })

  describe('native dialog', () => {
    const setup = (markup = createModalHTML(), config = {}) => {
      fixtureEl.innerHTML = markup
      const el = fixtureEl.querySelector<HTMLDialogElement>('.modal')!
      return { el, modal: new Modal(el, config) }
    }

    const countHidden = (el: Element) => {
      const listener = vi.fn()
      el.addEventListener('hidden.bs.modal', listener)
      return listener
    }

    const nextTask = () => new Promise((resolve) => setTimeout(resolve, 30))

    it('should throw on an element that is not a dialog', () => {
      const { modal } = setup('<div class="modal"></div>')

      expect(() => modal.show()).toThrow(TypeError)
      expect(document.body.classList.contains('modal-open')).toBe(false)
    })

    it('should fire hidden once', async () => {
      const { el, modal } = setup()
      const hidden = countHidden(el)

      await modal.show()
      await modal.hide()
      await nextTask()

      expect(hidden).toHaveBeenCalledTimes(1)
    })

    it('should stay open when a hidden listener opens it again', async () => {
      const { el, modal } = setup()

      await modal.show()
      el.addEventListener('hidden.bs.modal', () => void modal.show(), { once: true })
      await modal.hide()
      await nextTask()

      expect(el.open).toBe(true)
      expect(modal._isShown).toBe(true)
      expect(document.body.style.overflow).toBe('hidden')
    })

    it('should clean up when the browser closes it during the opening transition', async () => {
      const { el, modal } = setup(createModalHTML().replace('"modal"', '"modal fade"'))
      const shown = vi.fn()
      const hidden = countHidden(el)
      el.addEventListener('shown.bs.modal', shown)
      el.querySelector<HTMLElement>('.modal-dialog')!.style.transition = 'transform 0.2s'

      const promise = modal.show()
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
      const { el, modal } = setup()
      await modal.show()

      expect(pressEscape(el.querySelector('button')!)).toBe(true)
      expect(modal._isShown).toBe(false)
      expect(pressEscape(el)).toBe(false)
    })

    it('should stay open on every Escape when keyboard is false', async () => {
      const { el, modal } = setup(undefined, { keyboard: false })
      await modal.show()
      ;(document.activeElement as HTMLElement).blur()

      expect(pressEscape(el)).toBe(true)
      expect(pressEscape(el)).toBe(true)
      expect(modal._isShown).toBe(true)
      expect(el.contains(document.activeElement)).toBe(true)
    })

    it('should leave Escape to a popup or a dialog inside it', async () => {
      const { el, modal } = setup(createModalHTML().replace('<p>Content</p>', '<input><dialog open><button id="inner">Inner</button></dialog>'))
      await modal.show()
      const field = el.querySelector('input')!
      field.addEventListener('keydown', (event) => event.preventDefault())

      pressEscape(field)
      expect(pressEscape(el.querySelector('#inner')!)).toBe(false)
      expect(modal._isShown).toBe(true)
    })

    it('should ignore the cancel event of a file input inside it', async () => {
      const { el, modal } = setup(createModalHTML().replace('<p>Content</p>', '<input type="file">'))
      await modal.show()

      dispatchCancel(el.querySelector('input')!)

      expect(modal._isShown).toBe(true)
    })

    it('should leave a dialog opened without the plugin alone', async () => {
      const { el, modal } = setup()
      el.show()

      await modal.show()
      expect(modal._isShown).toBe(false)

      dispatchCancel(el)
      expect(el.open).toBe(true)
    })

    it('should keep the page locked until the last modal is gone', async () => {
      fixtureEl.innerHTML = createModalHTML() + createModalHTML()
      const [first, second] = Array.from(fixtureEl.querySelectorAll('.modal'), (el) => new Modal(el as HTMLElement))

      await first!.show()
      await second!.show()
      await first!.hide()
      expect(document.body.classList.contains('modal-open')).toBe(true)
      expect(document.body.style.overflow).toBe('hidden')

      await second!.hide()
      expect(document.body.classList.contains('modal-open')).toBe(false)
      expect(document.body.style.overflow).toBe('')
    })

    it('should ignore an inline open dialog when it locks the page', async () => {
      const { modal } = setup(createModalHTML() + '<dialog class="modal show" open></dialog>')

      await modal.show()
      expect(document.body.style.overflow).toBe('hidden')

      await modal.hide()
      expect(document.body.style.overflow).toBe('')
    })
  })

  describe('data-api trigger', () => {
    const click = (selector: string): MouseEvent => {
      const event = new MouseEvent('click', { bubbles: true, cancelable: true })
      fixtureEl.querySelector(selector)!.dispatchEvent(event)
      return event
    }

    it('should hide an open modal before showing another one', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<dialog class="modal" id="first"><div class="modal-dialog"><button data-bs-toggle="modal" data-bs-target="#second">Next</button></div></dialog>', '<dialog class="modal" id="second"><div class="modal-dialog"></div></dialog>'].join('')
        const firstEl = fixtureEl.querySelector('#first')!
        const secondEl = fixtureEl.querySelector('#second')!
        const first = new Modal(firstEl)
        const hide = vi.spyOn(first, 'hide')

        firstEl.addEventListener('shown.bs.modal', () => click('button'))
        secondEl.addEventListener('shown.bs.modal', () => {
          expect(hide).toHaveBeenCalledTimes(1)
          resolve()
        })

        first.show()
      })
    })

    it('should hide the modal when the trigger inside it targets it', () => {
      fixtureEl.innerHTML = '<dialog class="modal" id="self"><div class="modal-dialog"><button data-bs-toggle="modal" data-bs-target="#self">Close</button></div></dialog>'
      const modal = new Modal(fixtureEl.querySelector<HTMLElement>('#self')!)

      void modal.show()
      click('button')

      expect(modal._isShown).toBe(false)
    })

    it('should not follow a link trigger', () => {
      fixtureEl.innerHTML = '<a href="#linked" data-bs-toggle="modal">Open</a><dialog class="modal" id="linked"><div class="modal-dialog"></div></dialog>'

      expect(click('a').defaultPrevented).toBe(true)
      expect(Modal.getInstance(fixtureEl.querySelector('#linked')!)).not.toBeNull()
    })

    it('should ignore a trigger without a target', () => {
      fixtureEl.innerHTML = '<button data-bs-toggle="modal" data-bs-target="#missing">Open</button>'

      expect(() => click('button')).not.toThrow()
    })
  })

  describe('dispose of an open modal', () => {
    const shown = (el: Element, modal: Modal): Promise<void> =>
      new Promise((resolve) => {
        el.addEventListener('shown.bs.modal', () => resolve(), { once: true })
        void modal.show()
      })
    const isLocked = (): boolean => document.body.classList.contains('modal-open') && document.body.style.overflow === 'hidden'
    const isFree = (): boolean => !document.body.classList.contains('modal-open') && document.body.style.overflow === ''

    it('should unlock the page', async () => {
      fixtureEl.innerHTML = createModalHTML()
      const el = fixtureEl.querySelector('.modal')!
      const modal = new Modal(el)
      await shown(el, modal)
      expect(isLocked()).toBe(true)

      modal.dispose()

      expect(isFree()).toBe(true)
    })

    it('should unlock the page while the modal is closing', async () => {
      fixtureEl.innerHTML = createModalHTML()
      const el = fixtureEl.querySelector<HTMLElement>('.modal')!
      el.classList.add('fade')
      el.style.transition = 'opacity 50ms'
      const modal = new Modal(el)
      await shown(el, modal)

      void modal.hide()
      modal.dispose()

      expect(isFree()).toBe(true)
    })

    it('should not unlock the page for another modal', async () => {
      fixtureEl.innerHTML = createModalHTML() + createModalHTML()
      const [first, second] = fixtureEl.querySelectorAll('.modal')
      const closed = new Modal(first)
      const open = new Modal(second)
      await shown(second, open)

      closed.dispose()
      expect(isLocked()).toBe(true)

      open.dispose()
      expect(isFree()).toBe(true)
    })

    it('should keep the page locked for a modal stacked on it', async () => {
      fixtureEl.innerHTML = createModalHTML() + createModalHTML()
      const [parentEl, childEl] = fixtureEl.querySelectorAll('.modal')
      const parent = new Modal(parentEl)
      const child = new Modal(childEl, { stacked: true })
      await shown(parentEl, parent)
      await shown(childEl, child)

      parent.dispose()
      expect(isLocked()).toBe(true)

      await child.hide()
      expect(isFree()).toBe(true)
      child.dispose()
    })

    it('should put a modal stacked on it on the modal below', async () => {
      fixtureEl.innerHTML = createModalHTML() + createModalHTML() + createModalHTML()
      const [bottomEl, middleEl, topEl] = fixtureEl.querySelectorAll('.modal')
      const bottom = new Modal(bottomEl)
      const middle = new Modal(middleEl, { stacked: true })
      const top = new Modal(topEl, { stacked: true })
      await shown(bottomEl, bottom)
      await shown(middleEl, middle)
      await shown(topEl, top)

      middle.dispose()
      expect(isLocked()).toBe(true)
      expect(bottomEl.classList.contains('modal-stacked')).toBe(true)

      await top.hide()
      expect(bottomEl.classList.contains('modal-stacked')).toBe(false)
      expect(isLocked()).toBe(true)
      bottom.dispose()
      expect(isFree()).toBe(true)
    })

    it('should go back to the parent when a stacked modal is disposed', async () => {
      fixtureEl.innerHTML = createModalHTML() + createModalHTML()
      const [parentEl, childEl] = fixtureEl.querySelectorAll('.modal')
      const parent = new Modal(parentEl)
      const child = new Modal(childEl, { stacked: true })
      await shown(parentEl, parent)
      await shown(childEl, child)

      child.dispose()

      expect(isLocked()).toBe(true)
      expect(parentEl.classList.contains('modal-stacked')).toBe(false)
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
      expect(Modal.Default.modal).toBe(true)
      expect(Modal.DefaultType.modal).toBe('boolean')
    })

    it('should open with show() when modal is false: no top layer and no page lock', async () => {
      fixtureEl.innerHTML = createModalHTML()
      const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
      const modal = new Modal(modalEl, { modal: false })

      await modal.show()

      expect(modalEl.open).toBe(true)
      expect(modalEl.matches(':modal')).toBe(false)
      expect(modalEl.classList.contains('modal-nonmodal')).toBe(true)
      expect(modalEl.classList.contains('show')).toBe(true)
      expect(document.body.classList.contains('modal-open')).toBe(false)
      expect(document.body.style.overflow).toBe('')
    })

    it('should still open with showModal() by default, without the class', async () => {
      fixtureEl.innerHTML = createModalHTML()
      const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
      const modal = new Modal(modalEl)

      await modal.show()

      expect(modalEl.matches(':modal')).toBe(true)
      expect(modalEl.classList.contains('modal-nonmodal')).toBe(false)
      expect(document.body.classList.contains('modal-open')).toBe(true)

      await modal.hide()
    })

    it('should remove the class on hide and fire the same events', async () => {
      fixtureEl.innerHTML = createModalHTML()
      const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
      const modal = new Modal(modalEl, { modal: false })
      const events: string[] = []

      for (const name of ['show', 'shown', 'hide', 'hidden']) {
        modalEl.addEventListener(`${name}.bs.modal`, () => events.push(name))
      }

      await modal.show()
      await modal.hide()

      expect(modalEl.open).toBe(false)
      expect(modalEl.classList.contains('modal-nonmodal')).toBe(false)
      expect(events).toEqual(['show', 'shown', 'hide', 'hidden'])
    })

    it('should read data-bs-modal="false" and data-tblr-modal="false"', async () => {
      fixtureEl.innerHTML = createModalHTML().replace('class="modal"', 'class="modal" data-bs-modal="false"') + createModalHTML().replace('class="modal"', 'class="modal" data-tblr-modal="false"')

      for (const modalEl of fixtureEl.querySelectorAll<HTMLDialogElement>('.modal')) {
        const modal = new Modal(modalEl)

        await modal.show()

        expect(modalEl.matches(':modal')).toBe(false)
        expect(modalEl.classList.contains('modal-nonmodal')).toBe(true)
      }
    })

    it('should open from a data-bs-toggle trigger and give the focus back to it', async () => {
      fixtureEl.innerHTML = '<button type="button" data-bs-toggle="modal" data-bs-target="#nonModal">Open</button>' + createModalHTML().replace('class="modal"', 'class="modal" id="nonModal" data-bs-modal="false"')
      const trigger = fixtureEl.querySelector('button')!
      const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
      const shown = new Promise((resolve) => modalEl.addEventListener('shown.bs.modal', resolve, { once: true }))

      trigger.focus()
      trigger.click()
      await shown

      expect(modalEl.matches(':modal')).toBe(false)
      expect(modalEl.contains(document.activeElement)).toBe(true)

      await Modal.getInstance(modalEl)!.hide()

      expect(document.activeElement).toBe(trigger)
    })

    it('should close on Escape when the focus is inside', async () => {
      fixtureEl.innerHTML = createModalHTML()
      const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
      const modal = new Modal(modalEl, { modal: false })
      const hidden = new Promise((resolve) => modalEl.addEventListener('hidden.bs.modal', resolve, { once: true }))

      await modal.show()
      const event = pressEscape(modalEl.querySelector('.btn-close')!)
      await hidden

      expect(event.defaultPrevented).toBe(true)
      expect(modalEl.open).toBe(false)
    })

    it('should stay open on Escape with keyboard off, without the static transition', async () => {
      fixtureEl.innerHTML = createModalHTML()
      const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
      const modal = new Modal(modalEl, { modal: false, keyboard: false })
      const onHidePrevented = vi.fn()
      modalEl.addEventListener('hidePrevented.bs.modal', onHidePrevented)

      await modal.show()
      pressEscape(modalEl.querySelector('.btn-close')!)

      expect(modalEl.open).toBe(true)
      expect(modalEl.classList.contains('modal-static')).toBe(false)
      expect(onHidePrevented).not.toHaveBeenCalled()
    })

    it('should not hide on a click that has the dialog as its target', async () => {
      fixtureEl.innerHTML = createModalHTML()
      const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
      const modal = new Modal(modalEl, { modal: false })

      await modal.show()
      clickDialog(modalEl)
      await new Promise((resolve) => setTimeout(resolve, 30))

      expect(modalEl.open).toBe(true)
    })

    it('should not count as an open modal: a modal next to it locks and unlocks the page', async () => {
      fixtureEl.innerHTML = createModalHTML() + createModalHTML()
      const [nonModalEl, modalEl] = fixtureEl.querySelectorAll<HTMLDialogElement>('.modal')
      const nonModal = new Modal(nonModalEl, { modal: false })
      const modal = new Modal(modalEl)

      await nonModal.show()
      await modal.show()

      expect(document.body.classList.contains('modal-open')).toBe(true)
      expect(document.body.style.overflow).toBe('hidden')

      await modal.hide()

      expect(document.body.classList.contains('modal-open')).toBe(false)
      expect(document.body.style.overflow).toBe('')
      expect(nonModalEl.open).toBe(true)
    })

    it('should keep the page locked when it closes while a modal is open', async () => {
      fixtureEl.innerHTML = createModalHTML() + createModalHTML()
      const [nonModalEl, modalEl] = fixtureEl.querySelectorAll<HTMLDialogElement>('.modal')
      const nonModal = new Modal(nonModalEl, { modal: false })
      const modal = new Modal(modalEl)

      await nonModal.show()
      await modal.show()
      await nonModal.hide()

      expect(document.body.classList.contains('modal-open')).toBe(true)

      await modal.hide()
    })

    it('should not be the parent of a stacked modal', async () => {
      fixtureEl.innerHTML = createModalHTML() + createModalHTML()
      const [nonModalEl, modalEl] = fixtureEl.querySelectorAll<HTMLDialogElement>('.modal')
      const nonModal = new Modal(nonModalEl, { modal: false })
      const modal = new Modal(modalEl, { stacked: true })

      await nonModal.show()
      await modal.show()

      expect(modal._parent).toBeNull()
      expect(nonModalEl.classList.contains('modal-stacked')).toBe(false)

      await modal.hide()
    })

    it('should clean up when it is disposed while open', async () => {
      fixtureEl.innerHTML = createModalHTML()
      const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
      const modal = new Modal(modalEl, { modal: false })

      await modal.show()
      modal.dispose()

      expect(modalEl.open).toBe(false)
      expect(modalEl.classList.contains('modal-nonmodal')).toBe(false)
    })
  })

  describe('modal-instant', () => {
    it('should not be animated with modal-instant, also next to fade', () => {
      fixtureEl.innerHTML = '<dialog class="modal fade modal-instant"><div class="modal-dialog"></div></dialog>'
      const modal = new Modal(fixtureEl.querySelector<HTMLElement>('.modal')!)

      expect(modal._isAnimated()).toBe(false)
    })

    it('should show and hide in the same task', () => {
      fixtureEl.innerHTML = createModalHTML().replace('class="modal"', 'class="modal fade modal-instant"')
      const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
      const modal = new Modal(modalEl)
      const events: string[] = []

      for (const name of ['shown', 'hidden']) {
        modalEl.addEventListener(`${name}.bs.modal`, () => events.push(name))
      }

      modal.show()
      expect(events).toEqual(['shown'])
      expect(modalEl.open).toBe(true)

      modal.hide()
      expect(events).toEqual(['shown', 'hidden'])
      expect(modalEl.open).toBe(false)
    })
  })

  describe('cancel event', () => {
    it('should fire cancel.bs.modal before hide when Escape closes the modal', async () => {
      fixtureEl.innerHTML = createModalHTML()
      const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
      const modal = new Modal(modalEl)
      const events: string[] = []

      for (const name of ['cancel', 'hide', 'hidden']) {
        modalEl.addEventListener(`${name}.bs.modal`, () => events.push(name))
      }

      await modal.show()
      const hidden = new Promise((resolve) => modalEl.addEventListener('hidden.bs.modal', resolve, { once: true }))
      dispatchCancel(modalEl)
      await hidden

      expect(events).toEqual(['cancel', 'hide', 'hidden'])
    })

    it('should not fire it when keyboard is off', async () => {
      fixtureEl.innerHTML = createModalHTML()
      const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
      const modal = new Modal(modalEl, { keyboard: false })
      const onCancel = vi.fn()
      modalEl.addEventListener('cancel.bs.modal', onCancel)

      await modal.show()
      dispatchCancel(modalEl)

      expect(onCancel).not.toHaveBeenCalled()

      await modal.hide()
    })

    it('should not fire it for hide(), a dismiss button or a backdrop click', async () => {
      fixtureEl.innerHTML = createModalHTML()
      const modalEl = fixtureEl.querySelector('.modal')! as HTMLDialogElement
      const modal = new Modal(modalEl)
      const onCancel = vi.fn()
      modalEl.addEventListener('cancel.bs.modal', onCancel)
      const hidden = () => new Promise((resolve) => modalEl.addEventListener('hidden.bs.modal', resolve, { once: true }))

      await modal.show()
      await modal.hide()

      await modal.show()
      let done = hidden()
      modalEl.querySelector<HTMLElement>('.btn-close')!.click()
      await done

      await modal.show()
      done = hidden()
      clickDialog(modalEl)
      await done

      expect(onCancel).not.toHaveBeenCalled()
    })
  })
})
