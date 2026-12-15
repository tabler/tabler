import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { syncPublicDir } from '../copy-assets'

let root: string
let publicDir: string
let warnings: string[]
const logger = { warn: (message: string) => warnings.push(message) }

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'copy-assets-'))
  publicDir = join(root, 'public')
  warnings = []
})
afterEach(() => rmSync(root, { recursive: true, force: true }))

function write(file: string, content: string) {
  mkdirSync(dirname(join(root, file)), { recursive: true })
  writeFileSync(join(root, file), content)
}
const read = (file: string) => readFileSync(join(root, file), 'utf8')
const exists = (file: string) => existsSync(join(root, file))
const copy = (from: string, to: string, rest = {}) => ({ from: join(root, from), to: join(publicDir, to), label: '@tabler/core', ...rest })

describe('syncPublicDir', () => {
  it('copies a directory tree and a single file', () => {
    write('dist/css/tabler.css', 'a')
    write('dist/js/tabler.js', 'b')
    write('static/favicon.ico', 'c')
    const result = syncPublicDir({ publicDir, copies: [copy('dist', 'dist'), copy('static/favicon.ico', 'favicon.ico')] }, logger)
    expect(result).toEqual({ copied: 3, removed: 0, unchanged: 0 })
    expect([read('public/dist/css/tabler.css'), read('public/dist/js/tabler.js'), read('public/favicon.ico')]).toEqual(['a', 'b', 'c'])
  })

  it('copies nothing on a second run', () => {
    write('dist/css/tabler.css', 'a')
    const copies = [copy('dist', 'dist')]
    syncPublicDir({ publicDir, copies }, logger)
    expect(syncPublicDir({ publicDir, copies }, logger)).toEqual({ copied: 0, removed: 0, unchanged: 1 })
  })

  it('copies a file again when its source is newer or has another size', () => {
    write('dist/a.css', 'a')
    write('dist/b.css', 'b')
    const copies = [copy('dist', 'dist')]
    syncPublicDir({ publicDir, copies }, logger)
    write('dist/a.css', 'longer')
    const later = new Date(Date.now() + 60_000)
    utimesSync(join(root, 'dist/b.css'), later, later)
    expect(syncPublicDir({ publicDir, copies }, logger)).toEqual({ copied: 2, removed: 0, unchanged: 0 })
    expect(read('public/dist/a.css')).toBe('longer')
  })

  it('removes what no source has any more, and the directories left empty', () => {
    write('dist/css/tabler.css', 'a')
    write('public/dist/css/old.css', 'stale')
    write('public/dist/old/nested/file.js', 'stale')
    write('public/stray.txt', 'stale')
    const result = syncPublicDir({ publicDir, copies: [copy('dist', 'dist')] }, logger)
    expect(result).toEqual({ copied: 1, removed: 3, unchanged: 0 })
    expect([exists('public/dist/css/old.css'), exists('public/dist/old'), exists('public/stray.txt')]).toEqual([false, false, false])
    expect(read('public/dist/css/tabler.css')).toBe('a')
  })

  it('lets a later entry win when two write the same file', () => {
    write('core/logo.svg', 'core')
    write('docs/logo.svg', 'docs')
    syncPublicDir({ publicDir, copies: [copy('core', 'img'), copy('docs', 'img')] }, logger)
    expect(read('public/img/logo.svg')).toBe('docs')
  })

  it('skips `.vscode` directories', () => {
    write('dist/.vscode/settings.json', '{}')
    write('dist/a.css', 'a')
    syncPublicDir({ publicDir, copies: [copy('dist', 'dist')] }, logger)
    expect(exists('public/dist/.vscode')).toBe(false)
  })

  describe('a missing source', () => {
    it('throws and names the package to build', () => {
      expect(() => syncPublicDir({ publicDir, copies: [copy('dist', 'dist')] }, logger)).toThrow(/missing .*dist — build @tabler\/core first/)
    })

    it('throws when the directory is there but its required file is not', () => {
      write('dist/img/a.svg', 'a')
      const entry = copy('dist', 'dist', { requiredFile: join(root, 'dist/css/tabler.css') })
      expect(() => syncPublicDir({ publicDir, copies: [entry] }, logger)).toThrow(/missing .*tabler\.css/)
    })

    it('only warns for an optional entry, and still syncs the rest', () => {
      write('dist/a.css', 'a')
      const result = syncPublicDir({ publicDir, copies: [copy('libs', 'libs', { required: false }), copy('dist', 'dist')] }, logger)
      expect(result.copied).toBe(1)
      expect(warnings).toHaveLength(1)
      expect(warnings[0]).toContain('skipped — build @tabler/core to get it')
    })

    it('removes the copy of an optional entry whose source is gone', () => {
      write('public/libs/a.js', 'old')
      syncPublicDir({ publicDir, copies: [copy('libs', 'libs', { required: false })] }, logger)
      expect(exists('public/libs')).toBe(false)
    })
  })

  // @tabler/core cleans its dist while a dev server of another package starts:
  // a dangling link stands in for a file that vanished between listing and reading.
  describe('a source that disappears while it is read', () => {
    beforeEach(() => {
      write('dist/a.css', 'new')
      symlinkSync(join(root, 'dist/gone.css'), join(root, 'dist/b.css'))
      write('public/dist/a.css', 'old')
      write('public/dist/b.css', 'old')
    })

    it('keeps the existing copy when the entry allows it', () => {
      const result = syncPublicDir({ publicDir, copies: [copy('dist', 'dist', { allowDestinationFallback: true })] }, logger)
      expect(result).toEqual({ copied: 0, removed: 0, unchanged: 0 })
      expect([read('public/dist/a.css'), read('public/dist/b.css')]).toEqual(['old', 'old'])
      expect(warnings[0]).toContain('source changed during copy')
    })

    it('throws when it does not', () => {
      expect(() => syncPublicDir({ publicDir, copies: [copy('dist', 'dist')] }, logger)).toThrow(/ENOENT/)
    })
  })
})
