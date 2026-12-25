// The bundle manifest against the things it cannot generate: the scss entries
// the stylesheet build discovers by itself, the entry files of the JavaScript
// build, the size budget and the list of files with an SRI hash.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { bundles } from '../../shared/lib/bundles'
import { site } from '../../shared/lib/site'
import { isEntry } from '../stylesheet-pipeline'

const core = join(__dirname, '../../packages/core')
const json = <T>(file: string): T => JSON.parse(readFileSync(join(__dirname, '../..', file), 'utf8')) as T

describe('packages/core/bundles.json', () => {
  it('has a row for every scss entry, and no row without one', () => {
    const entries = readdirSync(join(core, 'scss'))
      .filter(isEntry)
      .map((file) => file.replace(/\.scss$/, ''))
    expect(bundles.css.map((sheet) => sheet.name).sort()).toEqual(entries.sort())
  })

  it('has an entry file for every bundle', () => {
    for (const bundle of bundles.js) expect(existsSync(join(core, 'js', `${bundle.name}.ts`)), `packages/core/js/${bundle.name}.ts`).toBe(true)
  })

  it('has a size budget for every file a bundle becomes, and no budget for a file that is gone', () => {
    const budget = json<{ bundlewatch: { files: { path: string }[] } }>('packages/core/package.json').bundlewatch.files.map((file) => file.path.replace(/^\.\//, ''))
    expect(budget.sort()).toEqual(bundles.distFiles().sort())
  })

  it('has an SRI hash for every CDN file, once the hashes are for the current version', () => {
    const sri = json<{ version: string; files: Record<string, string> }>('shared/data/sri.json')
    // Between a version bump and `generate:sri` the docs render the tags without `integrity`.
    if (sri.version !== site.version) return
    expect(Object.keys(sri.files).sort()).toEqual(bundles.cdnFiles(site.version).sort())
  })
})
