import { describe, expect, it } from 'vitest'
import { addPageDialog, drainPageDialogs } from './page-dialogs'

describe('page-dialogs registry', () => {
  it('drains registrations in insertion order and empties the registry', () => {
    const render = {}
    addPageDialog(render, '<div>a</div>')
    addPageDialog(render, '<div>b</div>')
    expect(drainPageDialogs(render)).toEqual(['<div>a</div>', '<div>b</div>'])
    expect(drainPageDialogs(render)).toEqual([])
  })

  it('passes promises through untouched', async () => {
    const render = {}
    const pending = Promise.resolve('<div>later</div>')
    addPageDialog(render, pending)
    const drained = drainPageDialogs(render)
    expect(drained[0]).toBe(pending)
    await expect(drained[0]).resolves.toBe('<div>later</div>')
  })

  it('keeps the dialogs of one render away from another', () => {
    const pageA = {}
    const pageB = {}
    addPageDialog(pageA, '<div>a</div>')
    addPageDialog(pageB, '<div>b</div>')
    expect(drainPageDialogs(pageB)).toEqual(['<div>b</div>'])
    expect(drainPageDialogs(pageA)).toEqual(['<div>a</div>'])
  })
})
