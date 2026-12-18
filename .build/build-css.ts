// CLI of the stylesheet pipeline, shared by @tabler/core, @tabler/preview and
// @tabler/docs: builds every scss entry of a directory and writes the result.
// What the css looks like is decided in stylesheet-pipeline.ts; this file only
// reads the arguments and writes files.
//
// --no-prefix skips the --tblr- pass, for a stylesheet that inlines vendor css
// whose variables are set at runtime (docs/scss/docs.scss).
//
// --fonts adds the @font-face rules of the fonts in core/fonts to tabler.css, see
// core/fonts/inter/inter.css and core/fonts/jetbrains-mono/jetbrains-mono.css.
//
// Usage: tsx ../.build/build-css.ts <scssDir> <outDir> [--rtl] [--minify] [--banner] [--no-prefix] [--fonts]
// (cwd = the package)
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { join } from 'node:path'
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'
import { buildStylesheet, isEntry, type Stylesheet, type StylesheetOutput } from './stylesheet-pipeline'

// A worker gets the arguments of the process that started it (see main()).
const args: string[] = isMainThread ? process.argv.slice(2) : workerData.args
const flags = args.filter((arg) => arg.startsWith('--'))
const [scssDir, outDir] = args.filter((arg) => !arg.startsWith('--'))
if (!scssDir || !outDir) {
  console.error('usage: tsx build-css.ts <scssDir> <outDir> [--rtl] [--minify] [--banner] [--no-prefix] [--fonts]')
  process.exit(1)
}

// The font rules of core, with the urls seen from dist/css instead of the font's
// own folder in dist/fonts. The comments stay in the source files.
function fontFaces(): string {
  return ['inter', 'jetbrains-mono']
    .map((font) =>
      readFileSync(join('fonts', font, `${font}.css`), 'utf8')
        .replace(/\/\*[\s\S]*?\*\/\s*/g, '')
        .replaceAll("url('./", `url('../fonts/${font}/`),
    )
    .join('\n')
}

// The whole pipeline for one entry, in memory.
function build(entry: string): Promise<Stylesheet> {
  return buildStylesheet(join(scssDir, entry), {
    outDir,
    rtl: flags.includes('--rtl'),
    minify: flags.includes('--minify'),
    banner: flags.includes('--banner'),
    prefix: !flags.includes('--no-prefix'),
    append: flags.includes('--fonts') && entry === 'tabler.scss' ? fontFaces() : undefined,
  })
}

// One thread per entry (at most one per core): sass and cssnano are
// synchronous, so entries built in one thread simply queue up behind the
// largest stylesheet. Workers inherit tsx's loader through execArgv.
function buildAll(entries: string[]): Promise<Stylesheet[]> {
  if (entries.length < 2) return Promise.all(entries.map(build))
  const results: Stylesheet[] = []
  let next = 0
  const run = (): Promise<void> =>
    new Promise((resolve, reject) => {
      const worker = new Worker(__filename, { workerData: { args } })
      const assign = () => {
        if (next < entries.length) worker.postMessage(next++)
        else void worker.terminate().then(() => resolve())
      }
      worker.on('message', ({ index, built }: { index: number; built: Stylesheet }) => {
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
function write(file: string, content: string): void {
  if (existsSync(file) && readFileSync(file, 'utf8') === content) return
  writeFileSync(file, content)
  console.log(`build-css: ${file}`)
}

function writeAll(outputs: (StylesheetOutput | undefined)[]): void {
  for (const output of outputs) {
    if (!output) continue
    write(output.file, output.css)
    write(`${output.file}.map`, output.map)
  }
}

function listEntries(): string[] {
  return readdirSync(scssDir).filter(isEntry)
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
  writeAll(built.flatMap(({ ltr, rtl }) => [ltr, rtl]))
  writeAll(built.flatMap(({ min, rtlMin }) => [min, rtlMin]))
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
