import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cdp } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { App, CloseButton, Spinner, themeOptions, useApp } from '../src'
import type { AppConfig } from '../src'
import themes from '../../core/dist/css/tabler-themes.css?raw'
import config from '../src/config.ts?raw'
import svelteConfig from '../../svelte/src/config.ts?raw'
import vueConfig from '../../vue/src/config.ts?raw'

// The provider has the types, but they bring the ones of Node with them
declare module 'vitest/browser' {
  interface CDPSession {
    send(method: 'Emulation.setEmulatedMedia', params: { features: { name: string; value: string }[] }): Promise<unknown>
  }
}

const html = document.documentElement
const attribute = (name: string) => html.getAttribute(name)

const system = (value: 'light' | 'dark') => cdp().send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value }] })

function Mode() {
  const { mode, resolvedMode, setMode } = useApp()
  return (
    <>
      <output>{`${mode} ${resolvedMode}`}</output>
      <button onClick={() => setMode('dark')}>Dark</button>
    </>
  )
}

const example = (config?: AppConfig) => (
  <App config={config}>
    <Mode />
    <CloseButton />
    <Spinner />
  </App>
)

const output = () => document.querySelector('output')?.textContent

beforeEach(async () => {
  localStorage.clear()
  html.lang = 'en'
  await system('light')
})

afterEach(() => localStorage.clear())

describe('App', () => {
  it('sets the config on `<html>`, follows it and brings the old values back', async () => {
    const screen = await render(example({ lang: 'ar', dir: 'rtl', theme: { primary: 'teal', radius: 0, borderWidth: 2 } }))
    expect([html.lang, html.dir]).toEqual(['ar', 'rtl'])
    expect(attribute('data-bs-theme-primary')).toBe('teal')
    expect(attribute('data-bs-theme-radius')).toBe('0')
    expect(attribute('data-bs-theme-border-width')).toBe('2')
    expect(attribute('data-bs-theme-base')).toBeNull()

    await screen.rerender(example({ theme: { primary: 'red' } }))
    await expect.poll(() => attribute('data-bs-theme-primary')).toBe('red')
    expect(html.lang).toBe('en')
    expect(attribute('data-bs-theme-radius')).toBeNull()

    await screen.unmount()
    expect(html.getAttributeNames().filter((name) => name.startsWith('data-bs-theme'))).toEqual([])
  })

  it('follows the system without a mode in the config', async () => {
    await render(example())
    await expect.poll(output).toBe('auto light')

    await system('dark')
    await expect.poll(output).toBe('auto dark')
    expect(attribute('data-bs-theme')).toBe('dark')
  })

  it('keeps the mode of the config when the system changes', async () => {
    // With core loaded, which follows the system on its own
    await import('@tabler/core')
    await render(example({ theme: { mode: 'light' } }))
    await expect.poll(output).toBe('light light')

    await system('dark')
    await expect.poll(() => matchMedia('(prefers-color-scheme: dark)').matches).toBe(true)
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(attribute('data-bs-theme')).toBe('light')
    expect(output()).toBe('light light')
  })

  it('saves the choice of the user, which then wins over the config', async () => {
    const screen = await render(example({ theme: { mode: 'light' } }))
    await screen.getByText('Dark').click()
    await expect.poll(output).toBe('dark dark')
    expect(attribute('data-bs-theme')).toBe('dark')
    expect(localStorage.getItem('tabler-theme')).toBe('dark')
    await screen.unmount()

    await render(example({ theme: { mode: 'light' } }))
    await expect.poll(output).toBe('dark dark')
  })

  it('translates the text of the components', async () => {
    const screen = await render(example({ labels: { close: 'Zamknij' } }))
    await expect.element(screen.getByRole('button', { name: 'Zamknij' })).toBeInTheDocument()
    expect(document.querySelector('.spinner-border')?.textContent).toBe('Loading')
  })

  it('is needed for `useApp`', async () => {
    await expect(render(<Mode />)).rejects.toThrow('inside an <App>')
  })
})

it('has the theme options of core', () => {
  const inCore = (name: string) => [...new Set([...themes.matchAll(new RegExp(`\\[data-bs-theme-${name}=['"]?([^'"\\]]+)`, 'g'))].map((match) => match[1]))].sort()
  // The defaults have no rule of their own
  const inOptions = (name: keyof typeof themeOptions, fallback?: string) =>
    themeOptions[name]
      .map(String)
      .filter((value) => value !== fallback)
      .sort()

  expect(inOptions('primary')).toEqual(inCore('primary'))
  expect(inOptions('base')).toEqual(inCore('base'))
  expect(inOptions('font')).toEqual(inCore('font'))
  expect(inOptions('radius')).toEqual(inCore('radius'))
  expect(inOptions('density', 'default')).toEqual(inCore('density'))
  expect(inOptions('borderWidth', '1')).toEqual(inCore('border-width'))
  expect(inOptions('shadow', 'default')).toEqual(inCore('shadow'))
})

it('has the same config as the Vue and Svelte packages', () => {
  expect(vueConfig).toBe(config)
  expect(svelteConfig).toBe(config)
})
