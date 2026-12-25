#!/usr/bin/env node
// Fails when a page breaks a rule of the design system: a hand-written `.btn`
// where <Button> exists, a class on a component that only its props may set, a
// raw color, an old token, a label that is too long. The rules are in DESIGN.md
// and in the `<name>.meta.ts` files in packages/astro/src/components; this script has none of its own.
//
// What was already wrong when the check arrived is counted in
// design-rules-baseline.json, by file, rule and offending text. A count that goes
// up fails. A count that goes down is written back on a local run and fails in
// CI, so the smaller file is committed with the fix.
//
// Run: pnpm run check:design-rules                     every page
//      pnpm run check:design-rules --update-baseline   accept what is there now
//      pnpm run check:design-rules --hook              one file, after an agent edit: reads
//                                                      the event of a Claude Code PostToolUse hook
//                                                      and exits 2 so the agent sees the errors
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkedPath, checkFiles, countBaseline, type DesignBaseline, type Finding, listFiles, loadDesignSystem, newFindings, shrinkBaseline, toBaseline } from './design-rules.mts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const baselineFile = join(root, '.build/design-rules-baseline.json')
const args = process.argv.slice(2)

const readBaseline = (): DesignBaseline => (existsSync(baselineFile) ? (JSON.parse(readFileSync(baselineFile, 'utf8')) as DesignBaseline) : {})
const writeBaseline = (baseline: DesignBaseline) => writeFileSync(baselineFile, `${JSON.stringify(baseline, null, 2)}\n`)

const describe = ({ file, line, rule, message, known }: Finding & { known: number }) => `${file}:${line} ${rule} ${message}${known > 0 ? ` (${known} like it already in this file)` : ''}`

function editedFile(): string {
  try {
    return (JSON.parse(readFileSync(0, 'utf8')) as { tool_input?: { file_path?: string } }).tool_input?.file_path ?? ''
  } catch {
    return ''
  }
}

async function hook(): Promise<number> {
  const file = editedFile()
  if (!file.endsWith('.astro') || !existsSync(file)) return 0

  const system = await loadDesignSystem(root)
  const problems: string[] = []

  const path = checkedPath(file, root, system)
  if (path) {
    const findings = checkFiles([path], root, system)
    const baseline = readBaseline()
    problems.push(...newFindings(findings, baseline).map(describe))
    const smaller = shrinkBaseline(baseline, findings, [path])
    if (problems.length === 0 && countBaseline(smaller) < countBaseline(baseline)) writeBaseline(smaller)
  }

  if (!relative(root, file).startsWith('..')) {
    const eslint = spawnSync(process.execPath, [join(root, 'node_modules/eslint/bin/eslint.js'), '--no-warn-ignored', '--quiet', file], { cwd: root, encoding: 'utf8' })
    if (eslint.status !== 0) problems.push(`${eslint.stdout ?? ''}${eslint.stderr ?? ''}`.trim())
  }

  if (problems.length === 0) return 0
  console.error(problems.join('\n'))
  return 2
}

async function all(): Promise<number> {
  const system = await loadDesignSystem(root)
  const files = listFiles(root, system)
  const findings = checkFiles(files, root, system)

  if (args.includes('--update-baseline')) {
    if (process.env.CI) throw new Error('The baseline is never written in CI.')
    writeBaseline(toBaseline(findings))
    console.log(`✓ Wrote ${findings.length} known errors to ${relative(root, baselineFile)}.`)
    return 0
  }

  const baseline = readBaseline()
  const added = newFindings(findings, baseline)
  for (const finding of added) console.error(describe(finding))
  if (added.length > 0) {
    console.error(`\n✖ New design system errors. The rules are in DESIGN.md and in ${system.componentFolder}/<name>.meta.ts.`)
    return 1
  }

  const before = countBaseline(baseline)
  const smaller = shrinkBaseline(baseline, findings)
  const fixed = before - countBaseline(smaller)
  if (fixed > 0 && process.env.CI) {
    console.error(`✖ ${fixed} known error(s) are fixed but still in ${relative(root, baselineFile)}. Run "pnpm run check:design-rules" and commit the file.`)
    return 1
  }
  if (fixed > 0) writeBaseline(smaller)
  console.log(`✓ No new design system errors in ${files.length} files (${before - fixed} known${fixed > 0 ? `, ${fixed} fixed and removed from the baseline` : ''}).`)
  return 0
}

const isHook = args.includes('--hook')
try {
  process.exitCode = await (isHook ? hook() : all())
} catch (error) {
  // In a hook only exit code 2 sends the message back to the agent.
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = isHook ? 2 : 1
}
