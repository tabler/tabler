// Builds the JavaScript bundles of @tabler/core: every bundle the manifest
// (packages/core/bundles.json) lists, all at once.
//
// build: vite, one run per bundle, writes <name>.js (UMD) and <name>.esm.js
// min:   terser on both, writes <name>.min.js and <name>.esm.min.js
//
// Usage: tsx .build/build-js.ts <build|min>   (cwd = core)
import { spawn } from 'node:child_process'
import { basename } from 'node:path'
import process from 'node:process'
import { bundles } from '../../../shared/lib/bundles'

const run = (command: string, args: string[], env: Record<string, string> = {}): Promise<void> =>
  new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: 'inherit', env: { ...process.env, ...env } })
    child.on('error', reject)
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`${command} ${args.join(' ')} exited with code ${code}`))))
  })

// --bypass-lock: the runs share one config file and would wait for each other.
const build = (name: string): Promise<void> => run('vite', ['build', '--bypass-lock', '--config', '.build/vite.config.mts'], { BASE_NAME: name })

const terser = (file: string, module: boolean): Promise<void> => {
  const min = file.replace(/\.js$/, '.min.js')
  return run('terser', [file, ...(module ? ['--module'] : []), '--compress', 'passes=2,ecma=2020', '--ecma', '2020', '--mangle', '--source-map', `content=${file}.map,filename=${min}.map,url=${basename(min)}.map`, '-o', min])
}

const minify = (name: string): Promise<void[]> => Promise.all([terser(`dist/js/${name}.js`, false), terser(`dist/js/${name}.esm.js`, true)])

const steps: Record<string, (name: string) => Promise<unknown>> = { build, min: minify }
const step = steps[process.argv[2] ?? '']
if (!step) {
  console.error('usage: tsx .build/build-js.ts <build|min>')
  process.exit(1)
}

Promise.all(bundles.js.map((bundle) => step(bundle.name))).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
