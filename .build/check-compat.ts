// Fails when the build drops something the last release shipped.
//
// The README promises semver: a project on `^1.0.0` updates without touching its
// own code. A removed class, custom property, Sass variable or file breaks that
// promise, and nothing else notices — the build is green, the tests pass, and
// the first report comes from a user (#3108). This check downloads the last
// release of `@tabler/core` from npm and compares its public surface with the
// working tree:
//
//   css      classes and custom properties of every dist/css/*.css
//   sass     `$variables`, and `@function` / `@mixin` names and parameters, in scss/
//   sass-type  a variable that was a Sass colour and is now a string: `darken($x, 5%)`
//            in a project stops compiling, and no alias can fix a type
//   js       top-level exports of dist/js/tabler.esm.js
//   file     every path under dist/ (libs, images, types), and scss/ partials
//
// Known breaks are listed in compat-baseline.txt. A line ending in
// `# accepted: <why>` is a decision; a line without it is a break still to fix.
// The check fails on a break that is not listed, and on a listed one that no
// longer breaks, so fixing one means deleting its line. `--strict` also fails
// while any unaccepted line is left: the release runs it that way.
//
// The baseline names the release it was written against (`# against: 1.6.0`).
// Once a newer release is on npm, every listed break shipped in it, so none of
// them can break against it: the check ignores the stale list and only warns.
// `--reset` empties the list and points it at the current release.
//
// Needs `packages/core/dist`, so run it after the core build. See the `tabler-backward-compat`
// skill for how to fix what it reports.
//
// Usage: tsx .build/check-compat.ts [--strict | --reset]
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { compareBaseline, readBaseline, writeBaseline } from './baseline'
import { compatBreaks } from './compat-surface'
import { pkgName, releasedPackage } from './released-package'

const coreDir = 'packages/core'
const baselineFile = '.build/compat-baseline.txt'
const strict = process.argv.includes('--strict')
const reset = process.argv.includes('--reset')
const againstPattern = /^#\s*against:\s*(\S+)\s*$/

async function main() {
  if (!existsSync(join(coreDir, 'dist/css/tabler.css'))) {
    throw new Error('packages/core/dist is missing — build core first: pnpm --filter @tabler/core build')
  }

  const { dir: released, version } = await releasedPackage()
  const breaks = new Set(compatBreaks(released, coreDir))

  const { lines, entries } = readBaseline(baselineFile)
  const againstIndex = lines.findIndex((line) => againstPattern.test(line))
  if (againstIndex === -1) throw new Error(`${baselineFile} has no \`# against: <version>\` line`)
  const against = againstPattern.exec(lines[againstIndex])![1]

  if (reset) {
    writeBaseline(baselineFile, [...lines.slice(0, againstIndex), `# against: ${version}`], [])
    console.log(`${baselineFile} emptied and pointed at ${pkgName}@${version}.`)
    return
  }

  // Written against an older release: every listed break shipped in the current one.
  const stale = against !== version
  const baseline = new Map<string, boolean>() // key → accepted
  for (const [key, note] of stale ? [] : entries) baseline.set(key, note.startsWith('accepted:'))
  if (stale) {
    console.warn(`${baselineFile} was written against ${pkgName}@${against}, npm has ${version}: its entries no longer apply. Run \`pnpm run check:compat --reset\` and commit the file.\n`)
  }

  const { added: unsorted, stale: fixed } = compareBaseline(breaks, baseline.keys())
  const added = unsorted.sort()
  const todo = [...baseline].filter(([key, accepted]) => !accepted && breaks.has(key)).map(([key]) => key)

  for (const key of added) console.error(`✗ ${key}`)
  if (added.length > 0) {
    console.error(`\n${added.length} new ${added.length === 1 ? 'break' : 'breaks'} against ${pkgName}@${version}. Keep the old name working as a deprecated alias — see the tabler-backward-compat skill.`)
  }
  if (fixed.length > 0) {
    console.error(`\nNo longer ${fixed.length === 1 ? 'a break' : 'breaks'} — delete from ${baselineFile}:\n${fixed.map((key) => `  ${key}`).join('\n')}`)
  }
  if (strict && todo.length > 0) {
    console.error(`\n--strict: ${todo.length} listed ${todo.length === 1 ? 'break is' : 'breaks are'} neither fixed nor accepted:\n${todo.map((key) => `  ${key}`).join('\n')}`)
  }
  if (added.length > 0 || fixed.length > 0 || (strict && todo.length > 0)) process.exit(1)

  const accepted = baseline.size - todo.length
  console.log(`OK — nothing new is missing compared with ${pkgName}@${version} (${todo.length} known breaks still to fix, ${accepted} accepted, in ${baselineFile}).`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
