import { describe, it, expect } from 'vitest'
import * as tabler from '../../tabler'
import { getRegistry } from '../../src/bootstrap/util/component-functions'

const entries = import.meta.glob<Record<string, unknown>>('../../components/*.ts', { eager: true })
const entryName = (file: string): string => file.replace(/^.*\/|\.ts$/g, '')
const defaults = new Map(Object.entries(entries).map(([file, module]) => [module.default, entryName(file)]))

const plugins = Object.entries(tabler).filter(([, value]) => typeof value === 'function' && typeof (value as { NAME?: unknown }).NAME === 'string')

describe('component entries', () => {
  it('has an entry for every plugin exported from tabler.ts', () => {
    const missing = plugins.filter(([, Plugin]) => !defaults.has(Plugin)).map(([name]) => name)

    expect(missing).toEqual([])
  })

  it('exports from every entry the same class as tabler.ts', () => {
    const exported = new Set(plugins.map(([, Plugin]) => Plugin))
    const foreign = [...defaults].filter(([value]) => value !== undefined && !exported.has(value as never)).map(([, name]) => name)

    expect(foreign).toEqual([])
  })

  it('registers every plugin entry for init() and dispose()', () => {
    const registered = new Set(getRegistry().map((registration) => registration.Plugin))
    const unregistered = [...defaults].filter(([value]) => value !== undefined && !registered.has(value as never)).map(([, name]) => name)

    expect(unregistered).toEqual([])
  })

  it('exports init, dispose and the theme helpers', () => {
    expect(entries['../../components/init.ts']).toMatchObject({ init: tabler.init, dispose: tabler.dispose })
    expect(entries['../../components/theme.ts']).toMatchObject({ getTheme: tabler.getTheme, setTheme: tabler.setTheme })
  })
})
