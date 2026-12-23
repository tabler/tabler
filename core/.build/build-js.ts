// Builds the JavaScript bundles of @tabler/core: every bundle the manifest
// (core/bundles.json) lists, all at once.
//
// build: vite, one run per bundle, writes <name>.js (UMD) and <name>.esm.js
// min:   terser on both, writes <name>.min.js and <name>.esm.min.js
//
// The core bundle and the plugin bundles are the exception: their ES module
// builds come from one more run, which also writes the file they share
// (`sharedJsModule` in shared/lib/bundles.ts).
//
// Usage: tsx .build/build-js.ts <build|min>   (cwd = core)
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { basename } from 'node:path'
import process from 'node:process'
import { bundles, sharedJsModule } from '../../shared/lib/bundles'

const run = (command: string, args: string[], env: Record<string, string> = {}, input?: string): Promise<void> =>
  new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: [input === undefined ? 'inherit' : 'pipe', 'inherit', 'inherit'], env: { ...process.env, ...env } })
    child.on('error', reject)
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`${command} ${args.join(' ')} exited with code ${code}`))))
    child.stdin?.end(input)
  })

const shared = bundles.jsShared().map((bundle) => bundle.name)
const sharedFile = `${sharedJsModule}.esm.js`

// --bypass-lock: the runs share one config file and would wait for each other.
const vite = (name: string): Promise<void> => run('vite', ['build', '--bypass-lock', '--config', '.build/vite.config.mts'], { BASE_NAME: name })

const build = (): Promise<unknown> => Promise.all([...bundles.js.map((bundle) => vite(bundle.name)), ...(shared.length ? [vite(sharedJsModule)] : [])])

// The values of --source-map are quoted: terser reads the option as JavaScript,
// and a bare `tabler-switch-icon.js.map` stops it at the keyword `switch`.
/**
 * `source` replaces the content of `file`: terser then reads it from stdin.
 * The source map still starts from the map of `file`, so `source` may only
 * differ from the file in the text of a line, not in its lines.
 */
const terser = (file: string, module: boolean, source?: string): Promise<void> => {
  const min = file.replace(/\.js$/, '.min.js')
  return run('terser', [...(source === undefined ? [file] : []), ...(module ? ['--module'] : []), '--compress', 'passes=2,ecma=2020', '--ecma', '2020', '--mangle', '--source-map', `content="${file}.map",filename="${min}.map",url="${basename(min)}.map"`, '-o', min], {}, source)
}

/**
 * A minified bundle imports minified files: the shared file, and the bundles
 * it needs (`needs` in the manifest). So those imports are rewritten before
 * terser runs.
 */
const imported = new Set([sharedFile, ...shared.map((name) => `${name}.esm.js`)])
const minifiedImports = (file: string): string => readFileSync(file, 'utf8').replace(/(from\s*")\.\/([\w-]+\.esm\.js)(")/g, (match, before: string, name: string, after: string) => (imported.has(name) ? `${before}./${name.replace(/\.js$/, '.min.js')}${after}` : match))

const minifyModule = (name: string): Promise<void> => {
  const file = `dist/js/${name}.esm.js`
  return shared.includes(name) ? terser(file, true, minifiedImports(file)) : terser(file, true)
}

const minify = (): Promise<unknown> => Promise.all([...bundles.js.flatMap((bundle) => [terser(`dist/js/${bundle.name}.js`, false), minifyModule(bundle.name)]), ...(shared.length ? [terser(`dist/js/${sharedFile}`, true)] : [])])

const steps: Record<string, () => Promise<unknown>> = { build, min: minify }
const step = steps[process.argv[2] ?? '']
if (!step) {
  console.error('usage: tsx .build/build-js.ts <build|min>')
  process.exit(1)
}

step().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
