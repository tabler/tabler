#!/usr/bin/env node
// Removes the private `_underscore` members of every class from the published
// declarations in dist/types. They are not public API, and without this step
// `tsc` lists each of them next to `show()` and `hide()`. The sources keep
// them as they are, so components can still reach each other's internals.
import ts from 'typescript'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const typesDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'types')

const isPrivate = (member: ts.ClassElement): boolean => member.name !== undefined && ts.isIdentifier(member.name) && member.name.text.startsWith('_')

const strip = (file: string): number => {
  const text = readFileSync(file, 'utf8')
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true)
  const ranges: [number, number][] = []

  const visit = (node: ts.Node): void => {
    if (ts.isClassDeclaration(node)) {
      for (const member of node.members) {
        if (isPrivate(member)) {
          // from the end of the member before it, so its comment goes too
          ranges.push([member.getFullStart(), member.getEnd()])
        }
      }
    }

    ts.forEachChild(node, visit)
  }

  visit(source)

  if (ranges.length === 0) {
    return 0
  }

  let result = text
  for (const [start, end] of ranges.reverse()) {
    result = result.slice(0, start) + result.slice(end)
  }

  writeFileSync(file, result)
  return ranges.length
}

let removed = 0
for (const entry of readdirSync(typesDir, { recursive: true, encoding: 'utf8' })) {
  if (entry.endsWith('.d.ts')) {
    removed += strip(join(typesDir, entry))
  }
}

console.log(`strip-private-types: removed ${removed} private members from dist/types`)
