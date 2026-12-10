#!/usr/bin/env node
// PreToolUse hook for Bash: before a command that opens a pull request or
// replaces its body, remind the agent that PR descriptions in this repo are
// written with the `mr-description` skill. It never blocks the command.
let input = ''
process.stdin.on('data', (chunk) => (input += chunk))
process.stdin.on('end', () => {
  let command = ''
  try {
    command = JSON.parse(input)?.tool_input?.command ?? ''
  } catch {
    return
  }

  const createsPr = /\bgh\s+pr\s+create\b/.test(command)
  const editsBody = /\bgh\s+pr\s+edit\b[^|;&]*--body/.test(command)
  const patchesBody = /\bgh\s+api\b[^|;&]*\/pulls\/\d+[^|;&]*\bbody=/.test(command)
  if (!createsPr && !editsBody && !patchesBody) return

  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        additionalContext:
          'PR titles and bodies in this repo must be written with the `mr-description` skill. ' +
          'If you have not loaded it for this PR, stop, load it, and rebuild the title and body from it ' +
          '(including the Vercel preview links for a visual change) before running this command.',
      },
    }),
  )
})
