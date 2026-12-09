// CLI of the stylesheet pipeline, shared by @tabler/core, @tabler/preview and
// @tabler/docs: builds every scss entry of a directory and writes the result.
// What the css looks like is decided in stylesheet-pipeline.ts; this file only
// reads the arguments and writes files.
//
// --no-prefix skips the --tblr- pass, for a stylesheet that inlines vendor css
// whose variables are set at runtime (docs/scss/docs.scss).
//
// Usage: tsx ../.build/build-css.ts <scssDir> <outDir> [--rtl] [--minify] [--banner] [--no-prefix]
// (cwd = the package)
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { buildStylesheet, isEntry, type StylesheetOutput } from './stylesheet-pipeline'

const args = process.argv.slice(2)
const flags = args.filter((arg) => arg.startsWith('--'))
const [scssDir, outDir] = args.filter((arg) => !arg.startsWith('--'))
if (!scssDir || !outDir) {
  console.error('usage: tsx build-css.ts <scssDir> <outDir> [--rtl] [--minify] [--banner] [--no-prefix]')
  process.exit(1)
}

// Skipping identical content keeps file watchers quiet for outputs a given scss
// edit did not actually change (the dev servers full-reload on these writes).
// Another build may also be copying the file right now (docs copies preview's
// tmp-assets while the preview build re-runs this script).
function write(file: string, content: string) {
  if (existsSync(file) && readFileSync(file, 'utf8') === content) return
  writeFileSync(file, content)
  console.log(`build-css: ${file}`)
}

// Wrapped in a function because tsx compiles root-level .ts as CJS, where
// top-level await is unavailable.
async function main() {
  const entries = readdirSync(scssDir).filter(isEntry)
  mkdirSync(outDir, { recursive: true })

  // All compile work is done before the first write: compiles take seconds
  // while writes take milliseconds, so watchers see one tight burst instead of
  // writes spread across the whole build (which would need a long reload
  // debounce).
  const outputs: StylesheetOutput[] = []
  for (const entry of entries) {
    const { ltr, rtl, min, rtlMin, warnings } = await buildStylesheet(join(scssDir, entry), {
      outDir,
      rtl: flags.includes('--rtl'),
      minify: flags.includes('--minify'),
      banner: flags.includes('--banner'),
      prefix: !flags.includes('--no-prefix'),
    })
    for (const warning of warnings) console.warn(`build-css: ${warning}`)
    outputs.push(...[ltr, rtl, min, rtlMin].filter((output) => output !== undefined))
  }

  for (const { file, css, map } of outputs) {
    write(file, css)
    write(`${file}.map`, map)
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
