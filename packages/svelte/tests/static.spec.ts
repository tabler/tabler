import { describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-svelte'
import { Alert, Avatar, Badge, Button } from '../src'
import CardExample from './CardExample.svelte'
import Icon from './Icon.svelte'
import { text } from './text'

/** The markup without the placeholder comments of Svelte and the spaces next to them. */
const html = (container: Element) => {
  const copy = container.cloneNode(true) as Element
  const comments = document.createNodeIterator(copy, NodeFilter.SHOW_COMMENT)
  for (let node = comments.nextNode(); node; node = comments.nextNode()) (node as Comment).remove()
  return copy.innerHTML.replace(/\s+(?=<)|(?<=>)\s+/g, '')
}
const first = (container: Element) => container.firstElementChild as HTMLElement

describe('Button', () => {
  it('is a plain button by default', async () => {
    const { container } = await render(Button, { children: text('Save') })
    expect(html(container)).toBe('<button type="button" class="btn"><span>Save</span></button>')
  })

  it('puts the variant before the color', async () => {
    const { container } = await render(Button, { color: 'danger', variant: 'ghost', size: 'sm', class: 'ms-auto', children: text('Delete') })
    expect(first(container).className).toBe('btn btn-ghost-danger btn-sm ms-auto')
  })

  it('renders a link with `href`, and takes a disabled one out of the tab order', async () => {
    const { container } = await render(Button, { href: '/users', disabled: true, children: text('Users') })
    const link = first(container)
    expect(link.tagName).toBe('A')
    expect(link.classList).toContain('disabled')
    expect(link.getAttribute('aria-disabled')).toBe('true')
    expect(link.tabIndex).toBe(-1)
  })

  it('is square with an icon and no label', async () => {
    const { container } = await render(Button, { 'icon': Icon, 'aria-label': 'Edit' })
    expect(first(container).classList).toContain('btn-icon')
    expect(container.querySelector('svg')?.getAttribute('class')).toBe('icon')
  })

  it('forwards the native attributes and listeners', async () => {
    const onclick = vi.fn()
    const { container } = await render(Button, { onclick, 'data-test': '1', 'type': 'submit', 'children': text('Go') })
    const button = first(container) as HTMLButtonElement
    button.click()
    expect(onclick).toHaveBeenCalledOnce()
    expect(button.dataset.test).toBe('1')
    expect(button.type).toBe('submit')
  })
})

describe('Badge, Avatar and Card', () => {
  it('renders the solid and the light badge', async () => {
    const solid = await render(Badge, { color: 'green' })
    expect(first(solid.container).className).toBe('badge bg-green text-green-fg')
    const light = await render(Badge, { color: 'green', light: true })
    expect(first(light.container).className).toBe('badge bg-green-lt')
  })

  it('shows the photo of an avatar instead of the initials', async () => {
    const { container } = await render(Avatar, { src: 'a"b.jpg', alt: 'Ann Lee', children: text('AL') })
    expect(first(container).style.backgroundImage).toContain('a\\"b.jpg')
    expect(first(container).textContent?.trim()).toBe('')
    expect(first(container).getAttribute('role')).toBe('img')
  })

  it('composes a card', async () => {
    const { container } = await render(CardExample)
    expect(html(container)).toBe('<div class="card"><div class="card-status-top bg-red"></div><div class="card-header"><h3 class="card-title">Traffic</h3></div><div class="card-body">Body</div></div>')
  })
})

describe('Alert', () => {
  it('unmounts when closed and says so once', async () => {
    const onClosed = vi.fn()
    const screen = await render(Alert, { color: 'danger', title: 'Error', dismissible: true, onClosed, children: text('Try again') })
    await screen.getByRole('button', { name: 'Close' }).click()
    await expect.poll(() => html(screen.container)).toBe('')
    expect(onClosed).toHaveBeenCalledOnce()
  })
})
