import { StrictMode, useState } from 'react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import * as core from '@tabler/core'
import { Button, Dropdown, DropdownItem, DropdownMenu, DropdownToggle, Modal, ModalBody, ModalFooter, ModalHeader, Tooltip } from '../src'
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
  function Example({ onOpenChange, onHidden, refuse, dialogClass }: { onOpenChange?: (open: boolean) => void; onHidden?: () => void; refuse?: boolean; dialogClass?: string }) {
    const [open, setOpen] = useState(false)
    return (
      <StrictMode>
        <Button onClick={() => setOpen(true)}>Open</Button>
        <Modal
          open={open}
          className={dialogClass}
          onHidden={onHidden}
          onOpenChange={(next) => {
            onOpenChange?.(next)
            if (!refuse) setOpen(next)
          }}
        >
          <ModalHeader title="Delete user" />
          <ModalBody>Sure?</ModalBody>
          <ModalFooter>
            <Button dismiss>Cancel</Button>
            <Button onClick={() => setOpen(false)}>Delete</Button>
          </ModalFooter>
        </Modal>
      </StrictMode>
    )
  }

  const opened = () => expect.poll(() => $('.modal.show[data-test-shown]')?.contains(document.activeElement)).toBe(true)
  const closed = () => expect.poll(() => $('.modal')).toBeNull()

  it('opens with a name, and gives the focus back after a close button', async () => {
    const onHidden = vi.fn()
    const screen = await render(<Example onHidden={onHidden} />)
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
    const onOpenChange = vi.fn()
    const screen = await render(<Example onOpenChange={onOpenChange} />)

    await screen.getByText('Open').click()
    await opened()
    await userEvent.keyboard('{Escape}')
    await closed()
    expect(onOpenChange.mock.calls).toEqual([[false]])

    await screen.getByText('Open').click()
    await opened()
    await screen.getByText('Delete', { exact: true }).click()
    await closed()
    expect(onOpenChange).toHaveBeenCalledOnce()
  })

  it('stays open when the parent does not change `open`', async () => {
    const onOpenChange = vi.fn()
    const screen = await render(<Example refuse onOpenChange={onOpenChange} />)
    await screen.getByText('Open').click()
    await opened()
    await userEvent.keyboard('{Escape}')
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect($('.modal')?.classList).toContain('show')
    await screen.unmount()
  })

  it('tells the parent when the browser closes the dialog', async () => {
    const onOpenChange = vi.fn()
    const onHidden = vi.fn()
    const screen = await render(<Example onOpenChange={onOpenChange} onHidden={onHidden} />)
    await screen.getByText('Open').click()
    await opened()
    ;($('.modal') as HTMLDialogElement).close()
    await closed()
    expect(onOpenChange.mock.calls).toEqual([[false]])
    expect(onHidden).toHaveBeenCalledOnce()
    expect(document.body.classList).not.toContain('modal-open')
  })

  it('opens again when the browser closes the dialog and the parent refuses', async () => {
    const onOpenChange = vi.fn()
    const screen = await render(<Example refuse onOpenChange={onOpenChange} />)
    await screen.getByText('Open').click()
    await opened()
    ;($('.modal') as HTMLDialogElement).close()
    await expect.poll(() => onOpenChange.mock.calls).toEqual([[false]])
    await opened()
    expect($('.modal')?.hasAttribute('open')).toBe(true)
    await screen.unmount()
  })

  it('stays visible when its class changes', async () => {
    const screen = await render(<Example dialogClass="a" />)
    await screen.getByText('Open').click()
    await opened()
    await screen.rerender(<Example dialogClass="b" />)
    expect($('.modal')?.className).toBe('modal modal-blur fade show b')
    await screen.unmount()
  })

  it('stays visible when it renders during the opening animation', async () => {
    const screen = await render(<Example dialogClass="a" />)
    await screen.getByText('Open').click()
    await expect.poll(() => $('.modal')?.hasAttribute('open')).toBe(true)
    await screen.rerender(<Example dialogClass="b" />)
    expect($('.modal')?.className).toBe('modal modal-blur fade show b')
    await opened()
    await screen.unmount()
  })

  it('ends closed when `open` flips during the opening animation', async () => {
    const modal = (open: boolean) => (
      <Modal open={open} onOpenChange={() => {}}>
        <ModalBody>Body</ModalBody>
      </Modal>
    )
    const screen = await render(modal(true))
    await expect.poll(() => $('.modal')?.hasAttribute('open')).toBe(true)
    await screen.rerender(modal(false))
    await closed()
  })

  it('closes when `backdrop` changes at the same time', async () => {
    const modal = (open: boolean) => (
      <Modal open={open} onOpenChange={() => {}} backdrop={open ? 'static' : true}>
        <ModalBody>Body</ModalBody>
      </Modal>
    )
    const screen = await render(modal(true))
    await opened()
    await screen.rerender(modal(false))
    await closed()
    expect(document.body.classList).not.toContain('modal-open')
  })

  it('unlocks the page when it unmounts while open', async () => {
    const screen = await render(<Example />)
    await screen.getByText('Open').click()
    await opened()
    await screen.unmount()
    await expect.poll(() => document.body.classList.contains('modal-open')).toBe(false)
    expect(document.body.style.overflow).toBe('')
  })
})

describe('Dropdown', () => {
  const example = (props: { menuClass?: string; onOpenChange?: (open: boolean) => void; onClick?: () => void } = {}) => (
    <Dropdown onOpenChange={props.onOpenChange}>
      <DropdownToggle>Actions</DropdownToggle>
      <DropdownMenu className={props.menuClass}>
        <DropdownItem onClick={props.onClick}>Edit</DropdownItem>
      </DropdownMenu>
    </Dropdown>
  )

  const ready = () => expect.poll(() => core.Dropdown.getInstance($('.dropdown-toggle')!)).not.toBeNull()

  it('opens, keeps `show` through a render, and closes after a choice', async () => {
    const onOpenChange = vi.fn()
    const onClick = vi.fn()
    const screen = await render(example({ onOpenChange, onClick }))
    await ready()

    await screen.getByText('Actions').click()
    await expect.element(screen.getByText('Edit')).toBeVisible()
    await screen.rerender(example({ onOpenChange, onClick, menuClass: 'w-100' }))
    expect($('.dropdown-menu')?.className).toBe('dropdown-menu show w-100')
    expect($('.dropdown-toggle')?.getAttribute('aria-expanded')).toBe('true')

    await screen.getByText('Edit').click()
    await expect.poll(() => $('.dropdown-menu')?.className).toBe('dropdown-menu w-100')
    expect(onClick).toHaveBeenCalledOnce()
    expect(onOpenChange.mock.calls).toEqual([[true], [false]])
  })

  it('disposes the plugin on unmount', async () => {
    const screen = await render(example())
    await ready()
    const toggle = $('.dropdown-toggle')!
    await screen.unmount()
    expect(core.Dropdown.getInstance(toggle)).toBeNull()
  })
})

describe('Tooltip', () => {
  const example = (content: string) => (
    <Tooltip content={content}>
      <Button>Hover</Button>
    </Tooltip>
  )

  it('shows on hover, takes new content and leaves with its element', async () => {
    const screen = await render(example('One'))
    await expect.poll(() => core.Tooltip.getInstance($('.btn')!)).not.toBeNull()
    await screen.rerender(example('Two'))
    await screen.getByText('Hover').hover()
    await expect.poll(() => $('.tooltip')?.textContent).toBe('Two')
    await screen.unmount()
  })
})
