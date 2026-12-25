import { describe, expect, it } from 'vitest'
import { extractWords } from '../src/content.js'

const words = (source: string) => extractWords(source)

describe('extractWords', () => {
  it('finds the classes of an HTML attribute', () => {
    expect([...words('<a class="btn btn-primary w-100" href="#">Save</a>')]).toEqual(expect.arrayContaining(['btn', 'btn-primary', 'w-100']))
  })

  it('finds the value of a data attribute, which turns a component on', () => {
    expect(words('<button data-bs-toggle="modal" data-bs-target="#m">')).toContain('modal')
  })

  it('finds classes in JSX, Vue and Svelte syntax', () => {
    expect(words(`<div className={clsx('card', active && 'card-active')} />`)).toContain('card-active')
    expect(words(`<div :class="{ 'btn-loading': busy, disabled }">`)).toContain('btn-loading')
    expect(words('<li class:active={current}>')).toContain('active')
    expect(words('el.classList.add(`badge`, "bg-red-lt")')).toContain('bg-red-lt')
  })

  it('finds a class used as a selector in a script', () => {
    expect(words(`document.querySelector('.navbar .nav-link')`)).toContain('nav-link')
  })

  it('keeps a class with a character outside the usual set whole', () => {
    expect([...words('<div class="w-1/2 sm:d-none">')]).toEqual(expect.arrayContaining(['w-1/2', 'sm:d-none']))
  })

  it('does not find a class that is put together at runtime', () => {
    expect(words('`btn-${color}`')).not.toContain('btn-primary')
  })
})
