import { describe, it, expect, afterEach } from 'vitest'
import AlertDialog from '../../src/alert-dialog'
import Modal from '../../src/bootstrap/modal'

const waitFor = async (selector: string): Promise<HTMLElement> => {
  for (let i = 0; i < 100; i++) {
    const el = document.querySelector<HTMLElement>(selector)
    if (el) return el
    await new Promise((r) => setTimeout(r, 20))
  }
  throw new Error(`missing ${selector}`)
}

const shown = async () => {
  const el = await waitFor('.modal.show')
  await new Promise((r) => setTimeout(r, 400))
  return el
}

// Without the stylesheet the dialog opens at once, so waiting for the element is too late
const whileOpening = (callback: (el: HTMLElement) => void) => {
  document.addEventListener('show.bs.modal', (event) => callback(event.target as HTMLElement), { once: true })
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
    expect(document.querySelector('.modal')).toBeNull()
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
    expect(document.querySelector('.modal.show')).not.toBeNull()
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
    expect(el.querySelector('.modal-body')?.firstElementChild?.className).toBe('alert-dialog-icon text-danger')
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
    expect(document.querySelectorAll('.modal')).toHaveLength(1)
    el.querySelector<HTMLElement>('[data-confirm]')!.click()
    expect(await first).toBe(true)

    const next = await shown()
    expect(next.querySelector('h3')?.textContent).toBe('Second')
    next.querySelector<HTMLElement>('[data-cancel]')!.click()
    expect(await second).toBe(false)
  })

  it('does not wait for a modal opened with `modal: false`', async () => {
    const panel = document.createElement('dialog')
    panel.className = 'modal'
    panel.innerHTML = '<div class="modal-dialog"></div>'
    document.body.append(panel)
    const nonmodal = new Modal(panel, { modal: false })
    await nonmodal.show()

    const promise = AlertDialog.confirm('Sure?')
    const el = await waitFor('.alert-dialog.show')
    await new Promise((r) => setTimeout(r, 400))
    el.querySelector<HTMLElement>('[data-confirm]')!.click()
    expect(await promise).toBe(true)
    nonmodal.dispose()
  })

  it('settles when dismissed while it is still opening', async () => {
    whileOpening((el) => el.querySelector<HTMLElement>('[data-confirm]')!.click())
    const promise = AlertDialog.confirm('Quick')
    expect(await promise).toBe(true)
  })

  it('settles when Escape is pressed while it is still opening', async () => {
    whileOpening(pressEscape)
    const promise = AlertDialog.confirm('Quick')
    expect(await promise).toBe(false)
  })

  it('stays open when Escape closes a layer inside it', async () => {
    const field = document.createElement('input')
    field.addEventListener('keydown', (event) => event.preventDefault())
    const promise = AlertDialog.confirm({ title: 'Pick a date', message: field })
    const el = await shown()
    pressEscape(field)
    await new Promise((r) => setTimeout(r, 400))
    expect(el.classList.contains('show')).toBe(true)
    el.querySelector<HTMLElement>('[data-cancel]')!.click()
    await promise
  })

  it('stays open when Escape closes a layer inside it while it is still opening', async () => {
    const field = document.createElement('input')
    field.addEventListener('keydown', (event) => event.preventDefault())
    let settled = false
    whileOpening(() => pressEscape(field))
    const promise = AlertDialog.confirm({ title: 'Pick a date', message: field }).then(() => {
      settled = true
    })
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
