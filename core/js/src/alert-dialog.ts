import { Modal } from './bootstrap'

const VARIANTS = ['primary', 'secondary', 'success', 'info', 'warning', 'danger'] as const

export type AlertDialogOptions = {
  title?: string
  message?: string | Element
  confirmText?: string
  cancelText?: string
  variant?: (typeof VARIANTS)[number]
  focus?: 'confirm' | 'cancel'
  icon?: string | Element
}

const ICONS: Record<string, string> = {
  'trash': 'M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3',
  'alert-triangle': 'M12 9v4M10.363 3.591l-8.106 13.534a1.914 1.914 0 0 0 1.636 2.871h16.214a1.914 1.914 0 0 0 1.636-2.87l-8.106-13.536a1.914 1.914 0 0 0-3.274 0M12 16h.01',
  'circle-check': 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M9 12l2 2l4-4',
  'info-circle': 'M3 12a9 9 0 1 0 18 0a9 9 0 0 0-18 0M12 9h.01M11 12h1v4h1',
  'help-circle': 'M3 12a9 9 0 1 0 18 0a9 9 0 0 0-18 0M12 16v.01M12 13a2 2 0 0 0 .914-3.782a1.98 1.98 0 0 0-2.414.483',
}

const SVG_NS = 'http://www.w3.org/2000/svg'

// An unknown name gives no icon, so a typo does not leave an empty badge
const createIcon = (icon: string | Element, variant: string): HTMLElement | null => {
  if (!(icon instanceof Element) && !Object.keys(ICONS).includes(icon)) {
    return null
  }

  const badge = document.createElement('span')
  badge.className = `alert-dialog-icon text-${variant}`

  if (icon instanceof Element) {
    badge.append(icon.cloneNode(true))
    return badge
  }

  const svg = document.createElementNS(SVG_NS, 'svg')
  const path = document.createElementNS(SVG_NS, 'path')
  const attributes = { 'class': 'icon', 'width': '24', 'height': '24', 'viewBox': '0 0 24 24', 'fill': 'none', 'stroke': 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }
  for (const [name, value] of Object.entries(attributes)) {
    svg.setAttribute(name, value)
  }
  path.setAttribute('d', ICONS[icon])
  svg.append(path)
  badge.append(svg)
  return badge
}

let counter = 0
let queue: Promise<unknown> = Promise.resolve()

const waitForOpenModal = (): Promise<void> =>
  new Promise((resolve) => {
    // A modal opened with `modal: false` leaves the page in use, so it does not hold the queue
    const openModal = document.querySelector('.modal.show:not(.modal-nonmodal)')
    if (!openModal) {
      resolve()
      return
    }
    openModal.addEventListener('hidden.bs.modal', () => resolve(), { once: true })
  })

const show = (input: string | AlertDialogOptions, withCancel: boolean): Promise<boolean> =>
  new Promise((resolve) => {
    const { title = withCancel ? 'Are you sure?' : 'Notice', message = '', confirmText = 'OK', cancelText = 'Cancel', variant = 'primary', focus = 'confirm', icon = '' } = typeof input === 'string' ? { title: input } : input
    const color = VARIANTS.includes(variant) ? variant : 'primary'
    const id = `tblr-alert-dialog-${++counter}`
    const root = document.createElement('dialog')
    const cancel = withCancel ? '<button type="button" class="btn btn-ghost" data-cancel></button>' : ''

    root.className = 'modal modal-blur alert-dialog fade'
    root.setAttribute('role', 'alertdialog')
    root.setAttribute('aria-labelledby', `${id}-title`)
    root.setAttribute('aria-describedby', `${id}-description`)
    root.innerHTML = `<div class="modal-dialog modal-dialog-centered"><div class="modal-content"><div class="modal-body"><h3 id="${id}-title" class="alert-dialog-title"></h3><div id="${id}-description" class="text-secondary"></div><div class="alert-dialog-actions"><button type="button" class="btn" data-confirm></button>${cancel}</div></div></div></div>`

    const set = (selector: string, text: string) => {
      root.querySelector(selector)!.textContent = text
    }
    set('h3', title)
    if (message instanceof Element) {
      root.querySelector(`#${id}-description`)!.append(message)
    } else {
      set(`#${id}-description`, message)
    }
    set('[data-confirm]', confirmText)
    root.querySelector('[data-confirm]')!.classList.add(`btn-${color}`)
    if (withCancel) {
      set('[data-cancel]', cancelText)
    }

    const badge = createIcon(icon, color)
    if (badge) {
      root.querySelector('.modal-body')!.prepend(badge)
    }

    // `showModal()` moves the focus here at once, so a key pressed during the
    // transition already lands on the right button
    root.querySelector<HTMLElement>(focus === 'cancel' && withCancel ? '[data-cancel]' : '[data-confirm]')!.autofocus = true

    document.body.append(root)

    let result = false
    let isShown = false
    let dismissRequested = false

    const dismiss = () => {
      if (isShown) {
        void modal.hide()
      } else {
        dismissRequested = true
      }
    }

    root.addEventListener('click', (event) => {
      const button = (event.target as Element).closest<HTMLElement>('[data-confirm], [data-cancel]')
      if (button) {
        result = 'confirm' in button.dataset
        dismiss()
      }
    })
    // `Modal` closes on Escape once it is open, but ignores the key while it is still
    // opening. It cancels the event too, so this listener has to be added before its own.
    root.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !event.defaultPrevented && !event.isComposing && !isShown) {
        dismissRequested = true
      }
    })

    const modal = new Modal(root, { backdrop: 'static', keyboard: true })

    root.addEventListener('shown.bs.modal', () => {
      isShown = true
      if (dismissRequested) {
        void modal.hide()
      }
    })
    root.addEventListener('hidden.bs.modal', () => {
      modal.dispose()
      root.remove()
      resolve(result)
    })

    void modal.show()
  })

const open = (input: string | AlertDialogOptions, withCancel: boolean): Promise<boolean> => {
  const result = queue.then(waitForOpenModal).then(() => show(input, withCancel))
  queue = result.catch(() => undefined)
  return result
}

// js-docs-start alert-dialog-init
const AlertDialog = {
  confirm: (options: string | AlertDialogOptions): Promise<boolean> => open(options, true),
  alert: async (options: string | AlertDialogOptions): Promise<void> => {
    await open(options, false)
  },
}
// js-docs-end alert-dialog-init

export default AlertDialog
