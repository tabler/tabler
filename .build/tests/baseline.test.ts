import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { compareBaseline, parseBaseline, readBaseline, writeBaseline } from '../baseline'

let dir: string
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'baseline-'))
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

describe('parseBaseline', () => {
  it('reads one entry per line and skips comments and blank lines', () => {
    const { entries } = parseBaseline('# header\n\n--tblr-a\n  docs-search  \n# another comment\nsass:$b\n')
    expect([...entries.keys()]).toEqual(['--tblr-a', 'docs-search', 'sass:$b'])
  })

  it('splits the note off an entry', () => {
    const { entries } = parseBaseline('css:tabler.css:.a # accepted: dropped upstream\ncss:tabler.css:.b\n')
    expect(entries.get('css:tabler.css:.a')).toBe('accepted: dropped upstream')
    expect(entries.get('css:tabler.css:.b')).toBe('')
  })

  it('does not take a comment that holds ` # ` for an entry', () => {
    expect(parseBaseline('# see # 12\n').entries.size).toBe(0)
  })

  it('keeps the lines as written, for a gate that stores data in a comment', () => {
    expect(parseBaseline('# against: 1.8.0\n.a\n').lines).toEqual(['# against: 1.8.0', '.a', ''])
  })
})

describe('readBaseline', () => {
  it('treats a missing file as an empty baseline', () => {
    expect(readBaseline(join(dir, 'none.txt')).entries.size).toBe(0)
  })
})

describe('compareBaseline', () => {
  it('reports a finding that is not listed, in the order found', () => {
    expect(compareBaseline(['c', 'a', 'b'], ['a']).added).toEqual(['c', 'b'])
  })

  it('reports a listed entry that is no longer found, in file order', () => {
    expect(compareBaseline(['a'], ['z', 'a', 'y']).stale).toEqual(['z', 'y'])
  })

  it('reports nothing when the two agree', () => {
    expect(compareBaseline(['a', 'b'], ['b', 'a'])).toEqual({ added: [], stale: [] })
  })

  it('counts a repeated finding once', () => {
    expect(compareBaseline(['a', 'a'], []).added).toEqual(['a'])
  })
})

describe('writeBaseline', () => {
  it('writes the header, then one entry per line, and reads back the same entries', () => {
    const file = join(dir, 'baseline.txt')
    writeBaseline(file, ['# one', '# two'], ['a', 'b'])
    expect(readFileSync(file, 'utf8')).toBe('# one\n# two\na\nb\n')
    expect([...readBaseline(file).entries.keys()]).toEqual(['a', 'b'])
  })

  it('writes an empty list as the header alone', () => {
    const file = join(dir, 'baseline.txt')
    writeFileSync(file, 'old\n')
    writeBaseline(file, ['# against: 1.8.1'], [])
    expect(readFileSync(file, 'utf8')).toBe('# against: 1.8.1\n')
  })
})
