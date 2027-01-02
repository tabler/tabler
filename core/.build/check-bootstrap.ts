// Fails when Tabler lacks a name of Bootstrap 6 that nobody has written down.
//
// Tabler 2.0 is a superset of Bootstrap 6 (docs/adr/0001): every class, custom
// property and part of the JavaScript API of the reference version exists here
// too. The reference version is the `bootstrap` dev dependency of core, pinned
// to one release. This is the first of the two proofs: it compares names. That
// a name also does the same is checked in the browser, on the pages with the
// Bootstrap 6 markup.
//
// Two files next to this script hold what is missing:
// - bootstrap-baseline.txt: the deviations, left out or defined differently on
//   purpose. Each line needs a reason after ` # `.
// - bootstrap-gaps.txt: the names still to add. It may only shrink, and it has
//   to be empty before 2.0 is released.
//
// A missing name that is in neither file fails the check, and so does a line
// that no longer applies. Nothing here needs dist/: the css comes from the
// stylesheet pipeline and the JavaScript from the TypeScript source.
//
// Usage: pnpm run check:bootstrap                  compare
//        pnpm run check:bootstrap --prune          delete the gaps that are closed
//        pnpm run check:bootstrap --new-reference  write the gaps again, only
//                                                  after the version has changed
import { readFileSync, realpathSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compareBaseline, readBaseline, writeBaseline } from '../../.build/baseline'
import { buildStylesheet } from '../../.build/stylesheet-pipeline'
import { cssSurface, jsSurface, KINDS, missingNames } from './bootstrap-surface'

const buildDir = dirname(fileURLToPath(import.meta.url))
const coreDir = resolve(buildDir, '..')
const baselineFile = join(buildDir, 'bootstrap-baseline.txt')
const gapsFile = join(buildDir, 'bootstrap-gaps.txt')
const shown = (file: string): string => relative(resolve(coreDir, '..'), file)

// A name that exists on both sides with another definition. The comparison
// cannot see it, so it only checks that the line still has a subject.
const DIFFERS = 'differs '
const REFERENCE = /^# Reference version: bootstrap@(\S+)$/

const count = (names: readonly string[]): string =>
  KINDS.map(({ prefix, label }) => [names.filter((name) => name.startsWith(prefix)).length, label] as const)
    .filter(([total]) => total > 0)
    .map(([total, label]) => `${total} ${label}`)
    .join(', ')

const gapsHeader = (version: string): string[] => [
  '# The names of Bootstrap 6 that Tabler does not have yet. This list may only shrink, and it has to',
  '# be empty before 2.0 is released. Add the name to core, then run `pnpm run check:bootstrap --prune`.',
  '# A name left out on purpose goes to bootstrap-baseline.txt, with the reason.',
  `# Reference version: bootstrap@${version}`,
]

async function main() {
  const args = process.argv.slice(2)
  const unknown = args.filter((arg) => arg !== '--prune' && arg !== '--new-reference')
  if (unknown.length > 0) throw new Error(`unknown option ${unknown.join(', ')}`)

  const bootstrapDir = realpathSync(join(coreDir, 'node_modules/bootstrap'))
  const { version } = JSON.parse(readFileSync(join(bootstrapDir, 'package.json'), 'utf8')) as { version: string }

  const bootstrapJs = jsSurface(join(bootstrapDir, 'js/src/index.ts'), join(bootstrapDir, 'js/src'))
  // A name the reader cannot follow would be a gap nobody hears about
  if (bootstrapJs.unresolved.length > 0) throw new Error(`bootstrap@${version} triggers an event whose name bootstrap-surface.ts cannot read: ${bootstrapJs.unresolved.join(', ')}`)

  const { css } = (await buildStylesheet(join(coreDir, 'scss/tabler.scss'))).expanded
  const reference = new Set([...cssSurface(readFileSync(join(bootstrapDir, 'dist/css/bootstrap.css'), 'utf8')), ...bootstrapJs.names])
  const tabler = new Set([...cssSurface(css), ...jsSurface(join(coreDir, 'js/tabler.ts'), join(coreDir, 'js')).names])

  const baseline = readBaseline(baselineFile).entries
  const gaps = readBaseline(gapsFile)
  const listed = [...gaps.entries.keys()]
  const listedVersion = gaps.lines.map((line) => REFERENCE.exec(line)?.[1]).find(Boolean)

  const differing = [...baseline.keys()].filter((name) => name.startsWith(DIFFERS))
  const deviations = [...baseline.keys()].filter((name) => !name.startsWith(DIFFERS))
  const missing = missingNames(reference, tabler)
  const open = missing.filter((name) => !baseline.has(name))

  if (args.includes('--new-reference')) {
    if (listedVersion === version) throw new Error(`${shown(gapsFile)} is already about bootstrap@${version}. New gaps are not added to it: add the name to core, or list it in ${shown(baselineFile)} with a reason.`)
    writeBaseline(gapsFile, gapsHeader(version), open)
    console.log(`wrote ${open.length} gaps against bootstrap@${version} to ${shown(gapsFile)}`)
    return
  }
  if (listedVersion !== version) {
    throw new Error(`${shown(gapsFile)} is about bootstrap@${listedVersion ?? '(none)'}, but ${version} is installed. The reference version moves only on purpose: review the release, then run \`pnpm run check:bootstrap --new-reference\`.`)
  }

  const { added, stale } = compareBaseline(open, listed)
  const pruned = args.includes('--prune')
  if (pruned && stale.length > 0) {
    const closed = new Set(stale)
    writeBaseline(
      gapsFile,
      gapsHeader(version),
      listed.filter((name) => !closed.has(name)),
    )
    console.log(`deleted ${stale.length} closed gaps from ${shown(gapsFile)}`)
  }

  const staleDeviations = [...compareBaseline(missing, deviations).stale, ...differing.filter((name) => !reference.has(name.slice(DIFFERS.length)) || !tabler.has(name.slice(DIFFERS.length)))]
  const unexplained = [...baseline].filter(([, reason]) => !reason).map(([name]) => name)

  for (const name of added) console.error(`✗ ${name} — in bootstrap@${version}, not in Tabler`)
  if (added.length > 0) console.error(`\n${added.length} new gap(s). Add the name to core, or list it in ${shown(baselineFile)} with the reason it is left out.\n`)
  if (!pruned) {
    for (const name of stale) console.error(`✗ ${name} — in ${shown(gapsFile)}, but no longer a gap`)
    if (stale.length > 0) console.error(`\n${stale.length} closed gap(s). Run \`pnpm run check:bootstrap --prune\` to delete the lines.\n`)
  }
  for (const name of staleDeviations) console.error(`✗ ${name} — in ${shown(baselineFile)}, but it no longer applies (delete the line)`)
  for (const name of unexplained) console.error(`✗ ${name} — in ${shown(baselineFile)} without a reason (write it after " # ")`)

  if (added.length > 0 || (!pruned && stale.length > 0) || staleDeviations.length > 0 || unexplained.length > 0) process.exit(1)

  const places = [...reference].filter((name) => name.includes(' on ')).length
  console.log(`OK — ${reference.size - places} names of bootstrap@${version} checked. Still missing: ${open.length > 0 ? `${open.length} (${count(open)})` : 'none'}. Deviations: ${baseline.size}.`)
}

main().catch((error) => {
  console.error(`check-bootstrap: ${error instanceof Error ? error.message : error}`)
  process.exit(1)
})
