import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { Alert, Avatar, Badge, Button, Card, CardBody, CardHeader } from '../src'

const first = (container: HTMLElement) => container.firstElementChild as HTMLElement

describe('Button', () => {
  it('is a plain button by default', async () => {
    const { container } = await render(<Button>Save</Button>)
    expect(container.innerHTML).toBe('<button class="btn" type="button">Save</button>')
  })

  it('puts the variant before the color', async () => {
    const { container } = await render(
      <Button color="danger" variant="ghost" size="sm" className="ms-auto">
        Delete
      </Button>,
    )
    expect(first(container).className).toBe('btn btn-ghost-danger btn-sm ms-auto')
  })

  it('renders a link with `href`, and takes a disabled one out of the tab order', async () => {
    const { container } = await render(
      <Button href="/users" disabled>
        Users
      </Button>,
    )
    const link = first(container)
    expect(link.tagName).toBe('A')
    expect(link.classList).toContain('disabled')
    expect(link.getAttribute('aria-disabled')).toBe('true')
    expect(link.tabIndex).toBe(-1)
  })

  it('is square with an icon and no label', async () => {
    const { container } = await render(<Button icon={<svg />} aria-label="Edit" />)
    expect(first(container).classList).toContain('btn-icon')
    expect(container.querySelector('svg')?.getAttribute('class')).toBe('icon')
  })

  it('forwards the ref and the native props', async () => {
    const ref = createRef<HTMLButtonElement>()
    const onClick = vi.fn()
    const { container } = await render(
      <Button ref={ref} onClick={onClick} data-test="1" type="submit">
        Go
      </Button>,
    )
    ref.current?.click()
    expect(onClick).toHaveBeenCalledOnce()
    expect(first(container).dataset.test).toBe('1')
    expect(ref.current?.type).toBe('submit')
  })
})

describe('Badge, Avatar and Card', () => {
  it('renders the solid and the light badge', async () => {
    const { container } = await render(
      <>
        <Badge color="green">New</Badge>
        <Badge color="green" light />
      </>,
    )
    expect(container.children[0].className).toBe('badge bg-green text-green-fg')
    expect(container.children[1].className).toBe('badge bg-green-lt')
  })

  it('shows the photo of an avatar instead of the initials', async () => {
    const { container } = await render(
      <Avatar src='a"b.jpg' alt="Ann Lee">
        AL
      </Avatar>,
    )
    expect(first(container).style.backgroundImage).toContain('a\\"b.jpg')
    expect(first(container).textContent).toBe('')
    expect(first(container).getAttribute('role')).toBe('img')
  })

  it('composes a card', async () => {
    const { container } = await render(
      <Card status="red">
        <CardHeader title="Traffic" titleAs="h3" />
        <CardBody>Body</CardBody>
      </Card>,
    )
    expect(container.innerHTML).toBe('<div class="card"><div class="card-status-top bg-red"></div><div class="card-header"><h3 class="card-title">Traffic</h3></div><div class="card-body">Body</div></div>')
  })
})

describe('Alert', () => {
  it('unmounts when closed and says so once', async () => {
    const onClosed = vi.fn()
    const screen = await render(
      <Alert color="danger" title="Error" dismissible onClosed={onClosed}>
        Try again
      </Alert>,
    )
    await screen.getByRole('button', { name: 'Close' }).click()
    await expect.poll(() => screen.container.innerHTML).toBe('')
    expect(onClosed).toHaveBeenCalledOnce()
  })
})
