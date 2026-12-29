import { h } from 'vue'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-vue'
import { userEvent } from 'vitest/browser'
import * as core from '@tabler/core'
import { Button, Modal, Tooltip } from '../src'
import DropdownExample from './DropdownExample.vue'
import ModalExample from './ModalExample.vue'
// The plugins read `display` and the transitions from the styles
import '../../core/dist/css/tabler.css'

const $ = (selector: string) => document.querySelector<HTMLElement>(selector)

beforeAll(() => {
  document.documentElement.lang = 'en'
  // The plugin ignores a close while the modal still fades in, so the tests wait for the end of it
  document.addEventListener('shown.bs.modal', (event) => (event.target as HTMLElement).setAttribute('data-test-shown', ''))
  document.addEventListener('hidden.bs.modal', (event) => (event.target as HTMLElement).removeAttribute('data-test-shown'))
})

afterEach(async () => {
  // Nothing of a plugin may stay on the page after its component is gone
  await expect.poll(() => $('.tooltip, .modal')).toBeNull()
})

describe('Modal', () => {
  const opened = () => expect.poll(() => $('.modal.show[data-test-shown]')?.contains(document.activeElement)).toBe(true)
  const closed = () => expect.poll(() => $('.modal')).toBeNull()

  it('opens with a name, and gives the focus back after a close button', async () => {
    const onHidden = vi.fn()
    const screen = await render(ModalExample, { props: { onHidden } })
    expect($('.modal')).toBeNull()

    await screen.getByText('Open').click()
    await opened()
    await expect.element(screen.getByRole('dialog', { name: 'Delete user' })).toBeVisible()

    await screen.getByText('Cancel').click()
    await closed()
    expect(onHidden).toHaveBeenCalledOnce()
    expect(document.activeElement?.textContent).toBe('Open')
    expect(document.body.classList).not.toContain('modal-open')
  })

  it('closes on Escape and from the parent', async () => {
    const onChange = vi.fn()
    const screen = await render(ModalExample, { props: { onChange } })

    await screen.getByText('Open').click()
    await opened()
    await userEvent.keyboard('{Escape}')
    await closed()
    expect(onChange.mock.calls).toEqual([[false]])

    await screen.getByText('Open').click()
    await opened()
    await screen.getByText('Delete', { exact: true }).click()
    await closed()
    expect(onChange).toHaveBeenCalledOnce()
  })

  it('stays open when the parent does not change `open`', async () => {
    const onChange = vi.fn()
    const screen = await render(ModalExample, { props: { refuse: true, onChange } })
    await screen.getByText('Open').click()
    await opened()
    await userEvent.keyboard('{Escape}')
    expect(onChange).toHaveBeenCalledWith(false)
    expect($('.modal')?.classList).toContain('show')
    await screen.unmount()
  })

  it('tells the parent when the browser closes the dialog', async () => {
    const onChange = vi.fn()
    const onHidden = vi.fn()
    const screen = await render(ModalExample, { props: { onChange, onHidden } })
    await screen.getByText('Open').click()
    await opened()
    ;($('.modal') as HTMLDialogElement).close()
    await closed()
    expect(onChange.mock.calls).toEqual([[false]])
    expect(onHidden).toHaveBeenCalledOnce()
    expect(document.body.classList).not.toContain('modal-open')
  })

  it('opens again when the browser closes the dialog and the parent refuses', async () => {
    const onChange = vi.fn()
    const screen = await render(ModalExample, { props: { refuse: true, onChange } })
    await screen.getByText('Open').click()
    await opened()
    ;($('.modal') as HTMLDialogElement).close()
    await expect.poll(() => onChange.mock.calls).toEqual([[false]])
    await opened()
    expect($('.modal')?.hasAttribute('open')).toBe(true)
    await screen.unmount()
  })

  it('stays visible when its class changes', async () => {
    const screen = await render(ModalExample, { props: { dialogClass: 'a' } })
    await screen.getByText('Open').click()
    await opened()
    await screen.rerender({ dialogClass: 'b' })
    expect($('.modal')?.className).toBe('modal modal-blur fade show b')
    await screen.unmount()
  })

  it('stays visible when it renders during the opening animation', async () => {
    const screen = await render(ModalExample, { props: { dialogClass: 'a' } })
    await screen.getByText('Open').click()
    await expect.poll(() => $('.modal')?.hasAttribute('open')).toBe(true)
    await screen.rerender({ dialogClass: 'b' })
    expect($('.modal')?.className).toBe('modal modal-blur fade show b')
    await opened()
    await screen.unmount()
  })

  it('ends closed when `open` flips during the opening animation', async () => {
    const screen = await render(Modal, { props: { open: true }, slots: { default: 'Body' } })
    await expect.poll(() => $('.modal')?.hasAttribute('open')).toBe(true)
    await screen.rerender({ open: false })
    await closed()
  })

  it('closes when `backdrop` changes at the same time', async () => {
    const screen = await render(Modal, { props: { open: true, backdrop: 'static' }, slots: { default: 'Body' } })
    await opened()
    await screen.rerender({ open: false, backdrop: true })
    await closed()
    expect(document.body.classList).not.toContain('modal-open')
  })

  it('unlocks the page when it unmounts while open', async () => {
    const screen = await render(ModalExample)
    await screen.getByText('Open').click()
    await opened()
    await screen.unmount()
    await expect.poll(() => document.body.classList.contains('modal-open')).toBe(false)
    expect(document.body.style.overflow).toBe('')
  })
})

describe('Dropdown', () => {
  const ready = () => expect.poll(() => core.Dropdown.getInstance($('.dropdown-toggle')!)).not.toBeNull()

  it('opens, keeps `show` through a render, and closes after a choice', async () => {
    const onOpenChange = vi.fn()
    const onChoose = vi.fn()
    const screen = await render(DropdownExample, { props: { onOpenChange, onChoose, menuClass: '' } })
    await ready()
    expect($('.dropdown-toggle')?.className).toBe('btn btn-primary dropdown-toggle')

    await screen.getByText('Actions').click()
    await expect.element(screen.getByText('Edit')).toBeVisible()
    await expect.poll(() => onOpenChange.mock.calls).toEqual([[true]])
    await screen.rerender({ menuClass: 'w-100' })
    expect($('.dropdown-menu')?.className).toBe('dropdown-menu show w-100')
    expect($('.dropdown-toggle')?.getAttribute('aria-expanded')).toBe('true')

    await screen.getByText('Edit').click()
    await expect.poll(() => $('.dropdown-menu')?.className).toBe('dropdown-menu w-100')
    expect(onChoose).toHaveBeenCalledOnce()
    expect(onOpenChange.mock.calls).toEqual([[true], [false]])
  })

  it('disposes the plugin on unmount', async () => {
    const screen = await render(DropdownExample)
    await ready()
    const toggle = $('.dropdown-toggle')!
    await screen.unmount()
    expect(core.Dropdown.getInstance(toggle)).toBeNull()
  })
})

describe('Tooltip', () => {
  it('shows on hover, takes new content and leaves with its element', async () => {
    const screen = await render(Tooltip, { props: { content: 'One' }, slots: { default: () => h(Button, null, () => 'Hover') } })
    await expect.poll(() => core.Tooltip.getInstance($('.btn')!)).not.toBeNull()
    await screen.rerender({ content: 'Two' })
    await screen.getByText('Hover').hover()
    await expect.poll(() => $('.tooltip')?.textContent).toBe('Two')
    await screen.unmount()
  })
})
