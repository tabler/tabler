#!/usr/bin/env node
// Checks that `dev` can be released. Run it before merging the `chore: update versions` pull
// request: `release:main` merges `dev` into `main` only after npm has the new version, which is
// too late to find out that the two branches went apart. It fails when:
//
//   1. `main` has commits that `dev` lacks, usually a hotfix: the release would ship without it.
//      Merge commits do not count, and neither does a commit cherry-picked to `dev` unchanged.
//   2. merging `dev` into `main` has conflicts.
//
// It compares the branches on origin and merges in memory (`git merge-tree`), so it works from
// any branch and changes no files, commits or local branches.
//
// The release workflow runs it on the commit it is about to publish, and stops before npm when
// it fails.
//
// Run: pnpm run release:check            (checks origin/dev)
//      pnpm run release:check <commit>   (checks that commit instead)

import { spawnSync } from 'node:child_process'
import { git, repoRoot } from './release-merge'

const script = 'release:check'
const source = process.argv[2] ?? 'origin/dev'
const target = 'origin/main'

/** Commits on `target` whose change is not on `source`, one line each. */
const missingCommits = (): string[] =>
  git(['log', '--no-merges', '--cherry-pick', '--right-only', '--format=%h %s (%an, %as)', `${source}...${target}`])
    .split('\n')
    .filter(Boolean)

/** Files that conflict when `source` is merged into `target`. */
const conflictingFiles = (): string[] => {
  const { status, stdout, stderr, error } = spawnSync('git', ['merge-tree', '--write-tree', '--name-only', '--no-messages', target, source], { cwd: repoRoot, encoding: 'utf8' })
  if (status === 0) return []
  // 1 means conflicts; anything else means that git could not do the merge at all.
  if (status !== 1) throw error ?? new Error(`${script}: git merge-tree failed (it needs git 2.38 or newer)\n${stderr}`)
  // The first line is the id of the merged tree.
  return stdout.trim().split('\n').slice(1)
}

const report = (message: string, lines: string[]): void => {
  console.error(`\n${script}: ${message}`)
  for (const line of lines) console.error(`  ${line}`)
}

const main = (): void => {
  git(['fetch', '--quiet', 'origin', 'dev', 'main'])

  const commits = missingCommits()
  if (commits.length > 0) report(`${commits.length} commit(s) on main are not on dev`, commits)

  const conflicts = conflictingFiles()
  if (conflicts.length > 0) report(`merging dev into main has conflicts in ${conflicts.length} file(s)`, conflicts)

  if (commits.length > 0 || conflicts.length > 0) {
    throw new Error(`\n${script}: not ready - merge \`main\` into \`dev\`, push \`dev\` and run this again`)
  }
  console.log(`${script}: ok - dev has every commit from main and merges into it without conflicts`)
}

try {
  main()
} catch (error: unknown) {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
}
