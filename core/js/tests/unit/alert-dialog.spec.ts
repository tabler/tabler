import { describe, it, expect, afterEach, vi } from 'vitest'
import AlertDialog from '../../src/alert-dialog'
import Dialog from '../../src/bootstrap/dialog'

const waitFor = async (selector: string): Promise<HTMLElement> => {
  for (let i = 0; i < 100; i++) {
    const el = document.querySelector<HTMLElement>(selector)
    if (el) return el
    await new Promise((r) => setTimeout(r, 20))
  }
  throw new Error(`missing ${selector}`)
}

const shown = async () => {
  const el = await waitFor('.dialog[open]')
  await new Promise((r) => setTimeout(r, 400))
  return el
}

// Without the stylesheet the dialog opens at once, so give it a transition to be in the middle of
const whileOpening = async (callback: (el: HTMLElement) => void) => {
  document.body.insertAdjacentHTML('beforeend', '<style>.dialog { transition: opacity 0.3s } @starting-style { .dialog[open] { opacity: 0 } }</style>')
  const isShown = vi.fn()
  document.addEventListener('shown.bs.dialog', isShown, { once: true })
  const el = await waitFor('.dialog[open]')
  expect(isShown).not.toHaveBeenCalled()
  callback(el)
}

const pressEscape = (el: HTMLElement) => el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))

describe('AlertDialog', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    document.body.className = ''
  })

  it('confirm resolves true on confirm click', async () => {
    const promise = AlertDialog.confirm({ title: 'Delete?', message: '<b>x</b>', confirmText: 'Delete', variant: 'danger' })
    const el = await shown()
    expect(el.getAttribute('role')).toBe('alertdialog')
    expect(el.querySelector('b')).toBeNull()
    expect(el.querySelector('.btn-danger')?.textContent).toBe('Delete')
    el.querySelector<HTMLElement>('[data-confirm]')!.click()
    expect(await promise).toBe(true)
    expect(document.querySelector('.dialog')).toBeNull()
  })

  it('confirm resolves false on cancel and on Escape', async () => {
    const first = AlertDialog.confirm('Sure?')
    const el = await shown()
    el.querySelector<HTMLElement>('[data-cancel]')!.click()
    expect(await first).toBe(false)

    const second = AlertDialog.confirm('Sure?')
    const el2 = await shown()
    pressEscape(el2)
    expect(await second).toBe(false)
  })

  it('does not close on backdrop click', async () => {
    const promise = AlertDialog.confirm('Sure?')
    const el = await shown()
    el.click()
    await new Promise((r) => setTimeout(r, 400))
    expect(document.querySelector('.dialog[open]')).not.toBeNull()
    el.querySelector<HTMLElement>('[data-cancel]')!.click()
    await promise
  })

  it('alert has a single button', async () => {
    const promise = AlertDialog.alert('Saved')
    const el = await shown()
    expect(el.querySelectorAll('button')).toHaveLength(1)
    el.querySelector('button')!.click()
    await promise
  })

  it('renders a built-in icon in the color of the variant', async () => {
    const promise = AlertDialog.confirm({ title: 'Delete?', icon: 'trash', variant: 'danger' })
    const el = await shown()
    expect(el.querySelector('.alert-dialog-icon.text-danger svg path')).not.toBeNull()
    expect(el.querySelector('.dialog-body')?.firstElementChild?.className).toBe('alert-dialog-icon text-danger')
    el.querySelector<HTMLElement>('[data-cancel]')!.click()
    await promise
  })

  it('puts the confirm button first and can focus the cancel button', async () => {
    const promise = AlertDialog.confirm({ title: 'Delete?', variant: 'danger', focus: 'cancel' })
    const el = await shown()
    expect(el.querySelector('.alert-dialog-icon')).toBeNull()
    expect(Array.from(el.querySelectorAll('button'), (button) => button.className)).toEqual(['btn btn-danger', 'btn btn-ghost'])
    expect(document.activeElement).toBe(el.querySelector('[data-cancel]'))
    el.querySelector<HTMLElement>('[data-cancel]')!.click()
    await promise
  })

  it.each(['trsh', 'constructor'])('shows no badge for the unknown icon name "%s"', async (icon) => {
    const promise = AlertDialog.alert({ title: 'Hi', icon })
    const el = await shown()
    expect(el.querySelector('.alert-dialog-icon')).toBeNull()
    el.querySelector('button')!.click()
    await promise
  })

  it('accepts an icon element', async () => {
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    icon.id = 'custom-icon'
    const promise = AlertDialog.alert({ title: 'Hi', icon })
    const el = await shown()
    expect(el.querySelector('.alert-dialog-icon #custom-icon')).not.toBeNull()
    el.querySelector('button')!.click()
    await promise
  })

  it('accepts a message element and keeps the reference', async () => {
    const field = document.createElement('select')
    field.innerHTML = '<option value="a">A</option><option value="b">B</option>'
    const promise = AlertDialog.confirm({ title: 'Delete user?', message: field })
    const el = await shown()
    expect(el.querySelector('[id$="-description"] select')).toBe(field)
    field.value = 'b'
    el.querySelector<HTMLElement>('[data-confirm]')!.click()
    expect(await promise).toBe(true)
    expect(field.value).toBe('b')
  })

  it('does not put an unknown variant into the markup', async () => {
    const promise = AlertDialog.confirm({ title: 'Hi', icon: 'trash', variant: 'x" onmouseover="alert(1)' as never })
    const el = await shown()
    expect(el.querySelector('[data-confirm]')?.className).toBe('btn btn-primary')
    expect(el.querySelector('.alert-dialog-icon')?.className).toBe('alert-dialog-icon text-primary')
    expect(el.querySelector('[onmouseover]')).toBeNull()
    el.querySelector<HTMLElement>('[data-cancel]')!.click()
    await promise
  })

  it('opens dialogs one at a time', async () => {
    const first = AlertDialog.confirm('First')
    const second = AlertDialog.confirm('Second')
    const el = await shown()
    expect(el.querySelector('h3')?.textContent).toBe('First')
    expect(document.querySelectorAll('.dialog')).toHaveLength(1)
    el.querySelector<HTMLElement>('[data-confirm]')!.click()
    expect(await first).toBe(true)

    const next = await shown()
    expect(next.querySelector('h3')?.textContent).toBe('Second')
    next.querySelector<HTMLElement>('[data-cancel]')!.click()
    expect(await second).toBe(false)
  })

  it('does not wait for a dialog opened with `modal: false`', async () => {
    const panel = document.createElement('dialog')
    panel.className = 'dialog'
    panel.innerHTML = '<div class="dialog-body"></div>'
    document.body.append(panel)
    const nonmodal = new Dialog(panel, { modal: false })
    await nonmodal.show()

    const promise = AlertDialog.confirm('Sure?')
    const el = await waitFor('.alert-dialog[open]')
    await new Promise((r) => setTimeout(r, 400))
    el.querySelector<HTMLElement>('[data-confirm]')!.click()
    expect(await promise).toBe(true)
    nonmodal.dispose()
  })

  it('waits until no dialog is open: neither one that was swapped in, nor a stacked one', async () => {
    document.body.insertAdjacentHTML(
      'beforeend',
      `<dialog class="dialog" id="first"><button type="button" data-bs-toggle="dialog" data-bs-target="#second"></button></dialog>
      <dialog class="dialog" id="second"></dialog>
      <dialog class="dialog" id="stacked" data-bs-stacked="true"></dialog>`,
    )
    const [first, second, stacked] = Array.from(document.querySelectorAll<HTMLDialogElement>('.dialog'), (el) => Dialog.getOrCreateInstance<Dialog>(el))
    await first.show()

    const promise = AlertDialog.confirm('Sure?')
    first._element.querySelector('button')!.click()
    await stacked.show()
    await new Promise((r) => setTimeout(r, 100))
    expect((first._element as HTMLDialogElement).open).toBe(false)
    expect((second._element as HTMLDialogElement).open).toBe(true)
    expect(document.querySelector('.alert-dialog')).toBeNull()

    await stacked.hide()
    await new Promise((r) => setTimeout(r, 100))
    expect(document.querySelector('.alert-dialog')).toBeNull()

    await second.hide()
    const el = await waitFor('.alert-dialog[open]')
    el.querySelector<HTMLElement>('[data-confirm]')!.click()
    expect(await promise).toBe(true)
  })

  it('settles when dismissed while it is still opening', async () => {
    const promise = AlertDialog.confirm('Quick')
    await whileOpening((el) => el.querySelector<HTMLElement>('[data-confirm]')!.click())
    expect(await promise).toBe(true)
  })

  it('settles when Escape is pressed while it is still opening', async () => {
    const promise = AlertDialog.confirm('Quick')
    await whileOpening(pressEscape)
    expect(await promise).toBe(false)
  })

  it('stays open when Escape closes a layer inside it', async () => {
    const field = document.createElement('input')
    field.addEventListener('keydown', (event) => event.preventDefault())
    const promise = AlertDialog.confirm({ title: 'Pick a date', message: field })
    const el = await shown()
    pressEscape(field)
    await new Promise((r) => setTimeout(r, 400))
    expect((el as HTMLDialogElement).open).toBe(true)
    el.querySelector<HTMLElement>('[data-cancel]')!.click()
    await promise
  })

  it('stays open when Escape closes a layer inside it while it is still opening', async () => {
    const field = document.createElement('input')
    field.addEventListener('keydown', (event) => event.preventDefault())
    let settled = false
    const promise = AlertDialog.confirm({ title: 'Pick a date', message: field }).then(() => {
      settled = true
    })
    await whileOpening(() => pressEscape(field))
    await new Promise((r) => setTimeout(r, 400))
    expect(settled).toBe(false)
    document.querySelector<HTMLElement>('[data-cancel]')!.click()
    await promise
  })

  it('returns focus to the opener', async () => {
    const opener = document.createElement('button')
    document.body.append(opener)
    opener.focus()
    const promise = AlertDialog.confirm('Focus')
    const el = await shown()
    expect(el.contains(document.activeElement)).toBe(true)
    el.querySelector<HTMLElement>('[data-cancel]')!.click()
    await promise
    expect(document.activeElement).toBe(opener)
  })
})
