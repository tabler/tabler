import { readFile } from 'node:fs/promises'
import { glob } from 'tinyglobby'

/** The source files scanned when the `content` option is not set, relative to the Vite root. */
export const DEFAULT_CONTENT = ['index.html', 'src/**/*.{html,htm,js,jsx,mjs,cjs,ts,tsx,vue,svelte,astro,md,mdx}']

// Everything between the characters that end a class name in markup, a string or an expression
const CHUNK = /[^\s"'`<>=;{}()[\],]+/g
const WORD = /[A-Za-z0-9_-]+/g

/**
 * Every word of a source file that could be a class name. There is no parsing: a class can sit
 * in an attribute, a string, an object key or a template, so any word that looks like one counts.
 * A class put together at runtime (`'btn-' + color`) is not found; that is what `safelist` is for.
 */
export function extractWords(source: string, into = new Set<string>()): Set<string> {
  for (const chunk of source.match(CHUNK) ?? []) {
    // the whole chunk too, for a class with a character outside WORD (`w-1/2`, `sm:d-none`)
    into.add(chunk)
    for (const word of chunk.match(WORD) ?? []) into.add(word)
  }
  return into
}

export interface ScanResult {
  words: Set<string>
  files: string[]
}

/** Reads the files matched by `patterns` (globs from `root`) and collects their words. */
export async function scanContent(root: string, patterns: string[], ignore: string[] = []): Promise<ScanResult> {
  const files = await glob(patterns, { cwd: root, absolute: true, ignore: ['**/node_modules/**', ...ignore] })
  const words = new Set<string>()
  await Promise.all(files.map(async (file) => extractWords(await readFile(file, 'utf8'), words)))
  return { words, files }
}
