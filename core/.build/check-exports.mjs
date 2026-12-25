#!/usr/bin/env node
// Checks the `exports` map in package.json against the built package:
//   1. the deep paths a project imports (dist files, scss, sources) resolve,
//      to the same file;
//   2. every entry point of the map resolves through the `import` condition
//      (the package is ESM only);
//   3. every file the map points at exists;
//   4. `sideEffects` covers every file that does something when it is imported,
//      otherwise bundlers drop `import '@tabler/core/map'`, and webpack also
//      drops a stylesheet import.
// It resolves `@tabler/core` from inside the package, which Node allows for a
// package with `exports`, so it needs `pnpm run build` first.
import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, relative } from 'node:path'
import picomatch from 'picomatch'

const coreDir = realpathSync(join(dirname(fileURLToPath(import.meta.url)), '..'))
const pkg = JSON.parse(readFileSync(join(coreDir, 'package.json'), 'utf8'))

// The `.esm.js` files and the UMD builds are gone in 2.0: `dist/js/<name>.js`
// is the ES module. A source path with no extension still resolves to `.ts`.
const legacy = {
  '': 'dist/js/tabler.js',
  '/package.json': 'package.json',
  '/libs.json': 'libs.json',
  '/bundles.json': 'bundles.json',
  '/dist/js/tabler.js': 'dist/js/tabler.js',
  '/dist/js/tabler.min.js': 'dist/js/tabler.min.js',
  '/dist/js/tabler.min.js.map': 'dist/js/tabler.min.js.map',
  '/dist/js/tabler-theme.min.js': 'dist/js/tabler-theme.min.js',
  '/dist/js/tabler-map.js': 'dist/js/tabler-map.js',
  '/dist/js/maps/world.js': 'dist/js/maps/world.js',
  '/dist/css/tabler.css': 'dist/css/tabler.css',
  '/dist/css/tabler.min.css': 'dist/css/tabler.min.css',
  '/dist/css/tabler.rtl.min.css': 'dist/css/tabler.rtl.min.css',
  '/scss/tabler.scss': 'scss/tabler.scss',
  '/scss/_variables.scss': 'scss/_variables.scss',
  '/js/tabler.ts': 'js/tabler.ts',
  '/js/tabler': 'js/tabler.ts',
  '/js/src/theme-config': 'js/src/theme-config.ts',
  '/js/src/bootstrap/modal': 'js/src/bootstrap/modal.ts',
}

const entries = {
  '/theme': 'dist/js/tabler-theme.js',
  '/map': 'dist/js/tabler-map.js',
  '/vector-map': 'dist/js/tabler-vector-map.js',
  '/maps/world': 'dist/js/maps/world.js',
}

const errors = []

for (const [subpath, expected] of Object.entries({ ...legacy, ...entries })) {
  const specifier = pkg.name + subpath
  try {
    const resolved = relative(coreDir, realpathSync(fileURLToPath(import.meta.resolve(specifier))))
    if (resolved !== expected) {
      errors.push(`${specifier} resolves to ${resolved}, expected ${expected}`)
    }
  } catch {
    errors.push(`${specifier} does not resolve (expected ${expected})`)
  }
}

// A target with `*` is checked through the entries above
for (const [key, value] of Object.entries(pkg.exports)) {
  for (const [condition, target] of Object.entries(typeof value === 'string' ? { default: value } : value)) {
    if (!target.includes('*') && !existsSync(join(coreDir, target))) {
      errors.push(`exports["${key}"].${condition} points at ${target}, which does not exist`)
    }
  }
}

// Every bundle registers behaviour, except the map data: it only exports an
// object, so a bundler may drop it when nothing uses it.
const bundles = JSON.parse(readFileSync(join(coreDir, 'bundles.json'), 'utf8')).js
const distFiles = (list) => list.flatMap(({ name }) => [`dist/js/${name}.js`, `dist/js/${name}.min.js`])
const isMapData = ({ kind }) => kind === 'map'

const withSideEffects = [
  ...distFiles(bundles.filter((bundle) => !isMapData(bundle))),
  ...bundles.filter((bundle) => !isMapData(bundle)).map(({ name }) => `js/${name}.ts`),
  ...readdirSync(join(coreDir, 'dist/css'))
    .filter((file) => file.endsWith('.css'))
    .map((file) => `dist/css/${file}`),
  'scss/tabler.scss',
  'dist/libs/nouislider/dist/nouislider.min.css',
  'dist/libs/nouislider/dist/nouislider.min.js',
]

const hasSideEffects = picomatch(pkg.sideEffects)

for (const file of withSideEffects) {
  if (!existsSync(join(coreDir, file))) {
    errors.push(`${file} does not exist, but the "sideEffects" check expects it`)
  } else if (!hasSideEffects(file)) {
    errors.push(`"sideEffects" does not cover ${file}, so bundlers drop a bare import of it`)
  }
}

for (const file of distFiles(bundles.filter(isMapData))) {
  if (hasSideEffects(file)) {
    errors.push(`"sideEffects" covers ${file}, which is data only and should stay droppable`)
  }
}

if (errors.length) {
  console.error(`check-exports: ${errors.length} problem(s) with "exports" or "sideEffects" in package.json:\n  ${errors.join('\n  ')}`)
  process.exit(1)
}

console.log(`check-exports: OK — ${Object.keys(legacy).length} deep paths and ${Object.keys(entries).length} entry points resolve, "sideEffects" covers ${withSideEffects.length} files`)
