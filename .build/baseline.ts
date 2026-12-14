// The baseline of a gate: the list of findings it already knows about.
//
// A gate that scans for a kind of problem (a dangling custom property, a class
// no stylesheet defines, a name the last release shipped and the build dropped)
// keeps its known findings in a text file. The contract is the same for all of
// them, and lives here:
// - a finding that is not listed fails the gate
// - a listed entry that is no longer found fails it too, so the file cannot go
//   stale: fixing a finding means deleting its line
//
// The file format: a line starting with `#` is a comment, any other non-empty
// line is one entry, and text after ` # ` on that line is a note about it.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

export interface Baseline {
  /** The file as written, one item per line, for a gate that keeps data in the comments. */
  lines: string[]
  /** entry → its note, or '' when it has none; in file order */
  entries: Map<string, string>
}

export function parseBaseline(source: string): Baseline {
  const lines = source.split('\n')
  const entries = new Map<string, string>()
  for (const line of lines) {
    const [entry = '', ...note] = line.split(' # ')
    const key = entry.trim()
    if (!key || key.startsWith('#')) continue
    entries.set(key, note.join(' # ').trim())
  }
  return { lines, entries }
}

/** A missing file is an empty baseline. */
export function readBaseline(file: string): Baseline {
  return parseBaseline(existsSync(file) ? readFileSync(file, 'utf8') : '')
}

/**
 * `added`: found, but not listed — in the order found.
 * `stale`: listed, but no longer found — in file order.
 */
export function compareBaseline(found: Iterable<string>, listed: Iterable<string>): { added: string[]; stale: string[] } {
  const foundSet = new Set(found)
  const listedSet = new Set(listed)
  return {
    added: [...foundSet].filter((key) => !listedSet.has(key)),
    stale: [...listedSet].filter((key) => !foundSet.has(key)),
  }
}

/** Writes the header comment lines, then one entry per line. */
export function writeBaseline(file: string, header: string[], entries: string[]): void {
  writeFileSync(file, [...header, ...entries, ''].join('\n'))
}
