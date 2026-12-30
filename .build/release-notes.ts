#!/usr/bin/env node
// Builds the body of the GitHub release for the version in core/package.json.
//
// `changesets` writes one changelog per package, and a changeset that touches
// several packages lands in each of them. So the entries are grouped by the
// package they belong to and shown once: core first, then whatever preview adds
// on top, then whatever is left in docs. The optional intro from
// .github/release-notes/<version>.md goes above everything. A prerelease such as
// 1.9.0-next.0 uses the intro of its final version, 1.9.0.md, unless it has one
// of its own.
//
// With `--changed-since <ref>` it builds the body of the version pull request
// instead: only the packages whose version differs from the one at <ref> are
// listed, each under its own version, and the intro shows only when core is one
// of them. A pull request that bumps the demo and the docs alone then lists
// their changes, not the notes of the last core release.
//
// Run: pnpm run release-notes [--changed-since <ref>] [outputFile]

import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const repoRoot = join(__dirname, '..')

const sections = [
  { dir: 'core', title: 'Core changes' },
  { dir: 'preview', title: 'Demo changes' },
  { dir: 'docs', title: 'Docs changes' },
]

interface PackageJson {
  version: string
}

const args = process.argv.slice(2)
const sinceIndex = args.indexOf('--changed-since')
const since = sinceIndex === -1 ? undefined : args[sinceIndex + 1]
const outputFile = args.find((arg, index) => !arg.startsWith('--') && (sinceIndex === -1 || index !== sinceIndex + 1))

if (sinceIndex !== -1 && !since) throw new Error('--changed-since needs a git ref')

const versionOf = (dir: string): string => (JSON.parse(readFileSync(join(repoRoot, dir, 'package.json'), 'utf8')) as PackageJson).version

const versionAt = (ref: string, dir: string): string => {
  const source = execFileSync('git', ['show', `${ref}:${dir}/package.json`], { cwd: repoRoot, encoding: 'utf8' })
  return (JSON.parse(source) as PackageJson).version
}

const coreVersion = versionOf('core')
const isChanged = (dir: string): boolean => !since || versionOf(dir) !== versionAt(since, dir)

// The `## <version>` block of a changelog, without its heading.
const versionBlock = (changelog: string, version: string): string => {
  const lines = changelog.split('\n')
  const start = lines.findIndex((line) => line.trim() === `## ${version}`)
  if (start === -1) return ''

  const rest = lines.slice(start + 1)
  const end = rest.findIndex((line) => line.startsWith('## '))
  return (end === -1 ? rest : rest.slice(0, end)).join('\n')
}

// Every top-level bullet, with the lines `changelog.cjs` indented under it.
// The `### Minor Changes` / `### Patch Changes` split is dropped: the release
// lists a package's changes as one flat set.
const bullets = (block: string): string[] => {
  const entries: string[] = []

  for (const line of block.split('\n')) {
    if (line.startsWith('- ')) entries.push(line)
    else if (line.startsWith('  ') && entries.length > 0) entries[entries.length - 1] += `\n${line}`
  }

  return entries
}

const seen = new Set<string>()
const parts: string[] = []

const finalVersion = coreVersion.replace(/-next\.\d+$/, '')
const intro = [coreVersion, finalVersion].map((version) => join(repoRoot, '.github', 'release-notes', `${version}.md`)).find((file) => existsSync(file))
if (isChanged('core') && intro) parts.push(readFileSync(intro, 'utf8').trim())

for (const { dir, title } of sections) {
  const changelog = join(repoRoot, dir, 'CHANGELOG.md')
  if (!existsSync(changelog) || !isChanged(dir)) continue

  const version = since ? versionOf(dir) : coreVersion
  const entries = bullets(versionBlock(readFileSync(changelog, 'utf8'), version)).filter((entry) => {
    if (seen.has(entry)) return false
    seen.add(entry)
    return true
  })

  if (entries.length > 0) parts.push(`## ${title}\n\n${entries.join('\n')}`)
}

const body = `${parts.join('\n\n')}\n`

if (outputFile) writeFileSync(outputFile, body)
else process.stdout.write(body)
