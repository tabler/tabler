// Steps of `release:main`: refresh the SRI hashes for the version in packages/core/package.json, and
// merge one branch into another through a temporary worktree, so the current checkout (and a
// dev server running from it) never switches branches.

import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
export const repoRoot = join(__dirname, '..')
const sriFile = 'shared/data/sri.json'
// The public skill quotes the cdn snippet, hashes included, so it changes with the SRI data.
const skillsDir = 'skills'

export const git = (args: string[], cwd = repoRoot): string => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
export const run = (command: string, args: string[], cwd = repoRoot): void => {
  execFileSync(command, args, { cwd, stdio: 'inherit' })
}

export const coreVersion = (root = repoRoot): string => {
  const { version } = JSON.parse(readFileSync(join(root, 'packages', 'core', 'package.json'), 'utf8')) as { version: string }
  return version
}

/** Fails unless the checkout is on `branch` and clean. */
export const requireBranch = (script: string, branch: string): string => {
  const current = git(['branch', '--show-current'])
  if (current !== branch) {
    throw new Error(`${script}: run this on the \`${branch}\` branch`)
  }
  if (git(['status', '--porcelain', '--untracked-files=no']) !== '') {
    throw new Error(`${script}: the working tree has uncommitted changes - commit or stash them first`)
  }
  return current
}

/** Whether `origin` has `branch`; fetches it when it does, so `origin/<branch>` is current. */
export const fetchBranchIfExists = (branch: string): boolean => {
  if (git(['ls-remote', '--heads', 'origin', branch]) === '') return false
  git(['fetch', 'origin', branch])
  return true
}

/** Runs `generate:sri --wait`, regenerates the public skills and commits what changed. */
export const commitSriHashes = (script: string, version: string): void => {
  const tsx = join(repoRoot, 'node_modules', '.bin', 'tsx')
  run(tsx, [join('.build', 'generate-sri.ts'), '--wait'])
  run(tsx, [join('.build', 'generate-agent-skills.ts')])

  const changed = git(['diff', '--name-only', 'HEAD', '--', sriFile, skillsDir]).split('\n').filter(Boolean)
  if (changed.length === 0) {
    console.log(`${script}: ${sriFile} and ${skillsDir}/ are already up to date`)
  } else {
    git(['commit', '-m', `Update SRI hashes for v${version}`, '--', sriFile, skillsDir])
    console.log(`${script}: committed ${changed.join(', ')}`)
  }
}

// Files two release lines always change on the same lines: the version fields and the top of
// the changelogs. On a conflict there the target branch is right (its version is newer, its
// changelog gets the entry from the GitHub release), so the merge keeps the target's side.
const versionFiles = /(^|\/)(package\.json|CHANGELOG\.md)$/

// Files a script writes. Each branch lists its own bundles and skills in them, so neither side of
// a conflict is right: the merge takes the target's side and `regenerate` writes them again.
const generatedFiles = /^(shared\/data\/sri\.json$|skills\/|docs\/lib\/agent-skills\/.*\/tokens\.md$)/

/**
 * Writes the generated files again with the scripts of the merged branch, and adds them to the
 * merge commit. Needed without a conflict too: a new version in packages/core/package.json is quoted in
 * files that only the target branch has.
 */
const regenerate = (script: string, worktree: string): void => {
  run('pnpm', ['install', '--frozen-lockfile'], worktree)
  // Only for the version that was just released, which is on the CDN. A branch with a version of
  // its own keeps its hashes; the docs ignore them when they belong to another version.
  if (coreVersion(worktree) === coreVersion()) {
    run('pnpm', ['run', 'generate:sri'], worktree)
  }
  run('pnpm', ['run', 'generate:agent-skills'], worktree)

  // `--all`, so a file the scripts create is added too. The worktree is a fresh checkout, and what
  // the install writes is in .gitignore.
  git(['add', '--all'], worktree)
  const changed = git(['diff', '--cached', '--name-only'], worktree).split('\n').filter(Boolean)
  if (changed.length === 0) return
  git(['commit', '--amend', '--no-edit'], worktree)
  console.log(`${script}: regenerated ${changed.join(', ')}`)
}

/**
 * Merges the local branch `source` into `origin/<target>` in a temporary worktree and pushes
 * the result to `target`. Conflicts in version files are resolved for the target, generated
 * files are written again; any other conflict aborts the merge and throws before anything is
 * pushed.
 */
export const mergeAndPush = (script: string, source: string, target: string, message: string): void => {
  const worktree = mkdtempSync(join(tmpdir(), `tabler-${target.replace(/\//g, '-')}-`))

  try {
    git(['worktree', 'add', '--detach', worktree, `origin/${target}`])
    const before = git(['rev-parse', 'HEAD'], worktree)
    try {
      git(['merge', '--no-edit', '-m', message, source], worktree)
    } catch {
      const conflicts = git(['diff', '--name-only', '--diff-filter=U'], worktree).split('\n').filter(Boolean)
      const other = conflicts.filter((file) => !versionFiles.test(file) && !generatedFiles.test(file))
      if (other.length > 0) {
        git(['merge', '--abort'], worktree)
        throw new Error(`${script}: merging ${source} into ${target} has conflicts in ${other.join(', ')} - merge \`origin/${source}\` into \`${target}\` by hand, keep the version and the changelog of \`${target}\`, and push it`)
      }
      console.log(`${script}: keeping the ${target} side of ${conflicts.join(', ')}`)
      git(['checkout', '--ours', '--', ...conflicts], worktree)
      git(['add', '--', ...conflicts], worktree)
      git(['commit', '--no-edit', '-m', message], worktree)
    }

    const after = git(['rev-parse', 'HEAD'], worktree)
    if (after === before) {
      console.log(`${script}: ${target} already has everything from ${source}`)
      return
    }
    // After a fast-forward the branch is `source` itself, whose generated files are up to date.
    if (after !== git(['rev-parse', source])) {
      regenerate(script, worktree)
    }
    run('git', ['push', 'origin', `HEAD:${target}`], worktree)
  } finally {
    git(['worktree', 'remove', '--force', worktree])
    rmSync(worktree, { recursive: true, force: true })
  }
}
