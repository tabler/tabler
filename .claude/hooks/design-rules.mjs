#!/usr/bin/env node
// PostToolUse hook for Edit, MultiEdit and Write: checks the edited .astro file
// against the design system rules (`.build/check-design-rules.mts --hook`).
//
// It runs the checker of the checkout the edited file belongs to, not the one
// in $CLAUDE_PROJECT_DIR. A session started in the main checkout still edits
// files in its worktrees (its own or a subagent's), and the main checkout may be
// on a branch without the checker, which would end in a silent exit 1.
// Exit 2 sends the findings back to the agent; anything else never blocks.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'

let input = ''
process.stdin.on('data', (chunk) => (input += chunk))
process.stdin.on('end', () => {
  let file = ''
  try {
    file = JSON.parse(input)?.tool_input?.file_path ?? ''
  } catch {
    return
  }
  if (!file.endsWith('.astro') || !existsSync(file)) return

  let top = ''
  try {
    top = execFileSync('git', ['-C', dirname(file), 'rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim()
  } catch {
    return
  }
  const checker = join(top, '.build/check-design-rules.mts')
  const tsx = join(top, 'node_modules/.bin/tsx')
  if (!existsSync(checker) || !existsSync(tsx)) return

  const run = spawnSync(tsx, [checker, '--hook'], { cwd: top, input, encoding: 'utf8' })
  if (run.status === 0) return
  if (run.status === 2) {
    process.stderr.write(run.stderr)
    process.exitCode = 2
    return
  }
  process.stderr.write(`The design rules hook failed (exit ${run.status ?? run.signal}):\n${run.stderr ?? ''}`)
  process.exitCode = 1
})
