#!/usr/bin/env node
// Writes core/img/card-networks/*.svg: the card network marks that `.credit-card`
// shows as images, without the tile that core/img/payments draws behind them.
//
// Visa, Discover, Mastercard and Maestro are drawn in core/scss/ui/_credit-card-networks.scss,
// and American Express uses its payments file as it is.
//
// Run: pnpm run generate:card-networks (also part of import:payments)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const imgDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'core', 'img')

interface Mark {
  /** x, y, width and height of the mark inside the 100x60 tile */
  viewBox: [number, number, number, number]
  /** drawn under the mark, for letters that are cut out of it */
  under?: string
}

const marks: Record<string, Mark> = {
  dinersclub: { viewBox: [27, 12, 45, 36] },
  jcb: { viewBox: [23.3, 10, 53.4, 40], under: '<path fill="#fff" d="M30 11h45.5v31a7 7 0 0 1-7 7h-44V17a6 6 0 0 1 5.5-6z"/>' },
  unionpay: { viewBox: [16.1, 8.1, 67.9, 43.7] },
}

const tile = /^(<svg[^>]*?) width="100" height="60"([^>]*?) viewBox="0 0 100 60">\s*<path fill="[^"]+" d="M0 0h100v60H0z"\/>/

/** Some payment files draw every path twice. Keeps the last copy, which is the one on top. */
function dropRepeatedPaths(svg: string): string {
  return svg.replace(/<path[^>]*\/>/g, (path, offset: number) => (svg.includes(path, offset + path.length) ? '' : path))
}

/** Drops the tile and the repeated paths, and crops the file to the mark. */
export function extractMark(svg: string, { viewBox, under = '' }: Mark): string {
  if (!tile.test(svg)) throw new Error('generate-card-networks: the file does not start with a 100x60 tile')
  const [, , width, height] = viewBox
  return dropRepeatedPaths(svg).replace(tile, `$1 width="${width}" height="${height}"$2 viewBox="${viewBox.join(' ')}">${under}`)
}

export function generateCardNetworks(): void {
  const outDir = join(imgDir, 'card-networks')
  mkdirSync(outDir, { recursive: true })
  for (const [name, mark] of Object.entries(marks)) {
    writeFileSync(join(outDir, `${name}.svg`), extractMark(readFileSync(join(imgDir, 'payments', `${name}.svg`), 'utf8'), mark))
  }
  console.log(`Wrote ${Object.keys(marks).length} card network marks to core/img/card-networks`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) generateCardNetworks()
