// Single-pass CSS pipeline shared by @tabler/core and @tabler/preview.
//
// Runs sass, autoprefixer, the --tblr- prefix, rtlcss and cssnano in one
// process; each output file is written exactly once, fully processed. The
// options mirror the CLI invocations this replaced:
// - sass --no-source-map --load-path=node_modules --style expanded
// - postcss (autoprefixer cascade:false, rtlcss for --rtl, external map with
//   annotation + sourcesContent)
// Minification is a cssnano pass restricted to lossless transforms, see minify().
//
// --banner adds the license comment before any source map is generated, so
// the maps account for its lines (#2766).
//
// --no-prefix skips the --tblr- pass, for a stylesheet that inlines vendor css
// whose variables are set at runtime (docs/scss/docs.scss).
//
// Usage: tsx ../.build/build-css.ts <scssDir> <outDir> [--rtl] [--minify] [--banner] [--no-prefix]
// (cwd = the package)
/// <reference path="./modules.d.ts" />
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { basename, join } from 'node:path'
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'
import { compile as compileSass } from 'sass'
import postcss, { type Result } from 'postcss'
import autoprefixer from 'autoprefixer'
import prefixCustomProperties from 'postcss-prefix-custom-properties'
import rtlcss from 'rtlcss'
import type { Options as CssnanoOptions } from 'cssnano'
import { addBanner } from '../shared/banner/index.mjs'
import { cssVarIgnore, cssVarPrefix, inlineValueComments } from './css-var-prefix'

// A worker gets the arguments of the process that started it (see main()).
const args: string[] = isMainThread ? process.argv.slice(2) : workerData.args
const flags = args.filter((arg) => arg.startsWith('--'))
const [scssDir, outDir] = args.filter((arg) => !arg.startsWith('--'))
if (!scssDir || !outDir) {
  console.error('usage: tsx build-css.ts <scssDir> <outDir> [--rtl] [--minify] [--banner] [--no-prefix]')
  process.exit(1)
}
const withRtl = flags.includes('--rtl')
const withMinify = flags.includes('--minify')
const withBanner = flags.includes('--banner')
const withPrefix = !flags.includes('--no-prefix')

const mapOptions = { inline: false, annotation: true, sourcesContent: true }

type Output = { file: string; content: string }
// What one scss entry produces: the readable files and, with --minify, their
// minified twins. Nothing is written until every entry is done, see main().
type Built = { plain: Output[]; minified: Output[]; warnings: string[] }

// sass + autoprefixer for one entry: scss/x.scss → outDir/x.css (+ .map)
async function compile(entry: string): Promise<{ outFile: string; result: Result }> {
  const outFile = join(outDir, `${basename(entry, '.scss')}.css`)
  const compiled = compileSass(join(scssDir, entry), { loadPaths: ['node_modules'], style: 'expanded' })
  // The sass CLI ends its output files with a newline; the JS API's css string
  // does not. Keep the byte-identical CLI behavior (the annotation comment then
  // lands after a blank line, exactly like `postcss --replace` produced).
  const css = `${compiled.css}\n`
  // Banner goes in before postcss runs, so the map it generates already counts
  // the banner's lines — and so does the rtl map chained onto it below.
  const input = withBanner ? addBanner(css, outFile) : css
  // Prefixing is its own pass, ahead of the one that generates the map:
  // postcss maps generated positions back to *its own input*, so renaming
  // inside the map-generating pass would leave every mapping — and the
  // embedded sourcesContent — describing css that no longer exists on disk.
  const { css: prefixed } = withPrefix ? await postcss([inlineValueComments, prefixCustomProperties({ prefix: cssVarPrefix, ignore: cssVarIgnore })]).process(input, { from: outFile, to: outFile, map: false }) : { css: input }
  const result = await postcss([autoprefixer({ cascade: false })]).process(prefixed, {
    from: outFile,
    to: outFile,
    map: mapOptions,
  })
  return { outFile, result }
}

// rtlcss over the prefixed, already autoprefixed output: outDir/x.css → outDir/x.rtl.css (+ .map)
async function rtl(entry: string, outFile: string, base: Result): Promise<{ outFile: string; result: Result }> {
  const rtlFile = join(outDir, `${basename(entry, '.scss')}.rtl.css`)
  // Same input the CLI read from disk: the prefixed css including its
  // sourceMappingURL annotation, so postcss picks up the previous map.
  // The previous map is not on disk (nothing is written yet) — pass it in.
  const result = await postcss([rtlcss()]).process(base.css, {
    from: outFile,
    to: rtlFile,
    map: { ...mapOptions, prev: base.map.toString() },
  })
  return { outFile: rtlFile, result }
}

// Every cssnano transform that rewrites values, merges or reorders is off:
// only comments (except `/*! … */`), whitespace, empty rules and selector
// formatting are minified, so numbers keep their full precision and at-rules
// pass through untouched. A new cssnano default plugin has to be added here.
const minifierOptions: CssnanoOptions = {
  disable: [
    'calc',
    'colormin',
    'convertValues',
    'discardOverridden',
    'merge',
    'minifyFontValues',
    'minifyGradients',
    'minifyParams',
    'normalizeCharset',
    'normalizeDisplayValues',
    'normalizePositions',
    'normalizeRepeatStyle',
    'normalizeString',
    'normalizeTimingFunctions',
    'normalizeUnicode',
    'normalizeUrl',
    'orderedValues',
    'reduceInitial',
    'reduceTransforms',
    'uniqueSelectors',
  ],
}

// cssnano over one produced file: outDir/x.css → outDir/x.min.css (+ .map).
// The file's own map is passed in, as it is not on disk yet.
// cssnano is ESM-only and this file runs as CJS under tsx, hence the import().
async function minify(inputFile: string, input: Result): Promise<{ outputs: Output[]; warnings: string[] }> {
  const { default: cssnano } = await import('cssnano')
  const minFile = inputFile.replace(/\.css$/, '.min.css')
  const result = await postcss([cssnano(minifierOptions)]).process(input.css, {
    from: inputFile,
    to: minFile,
    map: { ...mapOptions, prev: input.map.toString() },
  })
  return {
    outputs: [
      { file: minFile, content: result.css },
      { file: `${minFile}.map`, content: result.map.toString() },
    ],
    warnings: result.warnings().map((warning) => warning.toString()),
  }
}

// The whole pipeline for one entry, in memory.
async function build(entry: string): Promise<Built> {
  const built: Built = { plain: [], minified: [], warnings: [] }
  const compiled = await compile(entry)
  const results = withRtl ? [compiled, await rtl(entry, compiled.outFile, compiled.result)] : [compiled]
  for (const { outFile, result } of results) {
    built.plain.push({ file: outFile, content: result.css }, { file: `${outFile}.map`, content: result.map.toString() })
    if (!withMinify) continue
    const { outputs, warnings } = await minify(outFile, result)
    built.minified.push(...outputs)
    built.warnings.push(...warnings)
  }
  return built
}

// One thread per entry (at most one per core): sass and cssnano are
// synchronous, so entries built in one thread simply queue up behind the
// largest stylesheet. Workers inherit tsx's loader through execArgv.
function buildAll(entries: string[]): Promise<Built[]> {
  if (entries.length < 2) return Promise.all(entries.map(build))
  const results: Built[] = []
  let next = 0
  const run = (): Promise<void> =>
    new Promise((resolve, reject) => {
      const worker = new Worker(__filename, { workerData: { args } })
      const assign = () => {
        if (next < entries.length) worker.postMessage(next++)
        else void worker.terminate().then(() => resolve())
      }
      worker.on('message', ({ index, built }: { index: number; built: Built }) => {
        results[index] = built
        assign()
      })
      worker.on('error', reject)
      assign()
    })
  return Promise.all(Array.from({ length: Math.min(entries.length, availableParallelism()) }, run)).then(() => results)
}

// Skipping identical content keeps file watchers quiet for outputs a given scss
// edit did not actually change (the dev servers full-reload on these writes).
// Another process may also be copying the file right now (docs copies
// preview's tmp-assets, which a css watcher may be rebuilding).
function write(outputs: Output[]): void {
  for (const { file, content } of outputs) {
    if (existsSync(file) && readFileSync(file, 'utf8') === content) continue
    writeFileSync(file, content)
    console.log(`build-css: ${file}`)
  }
}

function listEntries(): string[] {
  return readdirSync(scssDir).filter((file) => file.endsWith('.scss') && !file.startsWith('_'))
}

// Wrapped in a function because tsx compiles root-level .ts as CJS, where
// top-level await is unavailable.
async function main() {
  const entries = listEntries()
  mkdirSync(outDir, { recursive: true })

  // All compile work is done before the first write: compiles take seconds while
  // writes take milliseconds, so watchers see one tight burst instead of writes
  // spread across the whole build (which would need a long reload debounce).
  const built = await buildAll(entries)
  for (const { warnings } of built) for (const warning of warnings) console.warn(`build-css: ${warning}`)
  write(built.flatMap(({ plain }) => plain))
  write(built.flatMap(({ minified }) => minified))
}

if (isMainThread) {
  main().catch((error) => {
    console.error(error)
    process.exit(1)
  })
} else {
  const entries = listEntries()
  parentPort?.on('message', (index: number) => {
    const entry = entries[index]
    if (entry === undefined) throw new Error(`build-css: no entry ${index}`)
    build(entry).then(
      (built) => parentPort?.postMessage({ index, built }),
      (error) => {
        // Rethrown outside the promise, so the worker dies and main() rejects.
        setImmediate(() => {
          throw error
        })
      },
    )
  })
}
