#!/usr/bin/env node
// Checks the `exports` map in package.json against the built package:
//   1. every path a 1.x project could import before the map existed still
//      resolves, to the same file;
//   2. every entry point of the map resolves, for a bundler and for Node;
//   3. every file the map points at exists.
// It resolves `@tabler/core` from inside the package, which Node allows for a
// package with `exports`, so it needs `pnpm run build` first.
import { createRequire } from 'node:module'
import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, relative } from 'node:path'

const coreDir = realpathSync(join(dirname(fileURLToPath(import.meta.url)), '..'))
const pkg = JSON.parse(readFileSync(join(coreDir, 'package.json'), 'utf8'))
const require = createRequire(join(coreDir, 'package.json'))

// A path with no extension is on the list on purpose: `require()` and esbuild
// added `.js` before the map existed, and TypeScript added `.ts`.
const legacy = {
  '': 'dist/js/tabler.js',
  '/package.json': 'package.json',
  '/libs.json': 'libs.json',
  '/dist/js/tabler.js': 'dist/js/tabler.js',
  '/dist/js/tabler.min.js': 'dist/js/tabler.min.js',
  '/dist/js/tabler.esm.js': 'dist/js/tabler.esm.js',
  '/dist/js/tabler.esm.min.js': 'dist/js/tabler.esm.min.js',
  '/dist/js/tabler.min.js.map': 'dist/js/tabler.min.js.map',
  '/dist/js/tabler': 'dist/js/tabler.js',
  '/dist/js/tabler.esm': 'dist/js/tabler.esm.js',
  '/dist/js/tabler-theme.min.js': 'dist/js/tabler-theme.min.js',
  '/dist/js/tabler-map.esm.js': 'dist/js/tabler-map.esm.js',
  '/dist/js/tabler-vector-map.esm.js': 'dist/js/tabler-vector-map.esm.js',
  '/dist/js/maps/world.esm.js': 'dist/js/maps/world.esm.js',
  '/dist/js/maps/world': 'dist/js/maps/world.js',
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
  '/core': 'dist/js/tabler-core.js',
  '/autosize': 'dist/js/tabler-autosize.js',
  '/banner': 'dist/js/tabler-banner.js',
  '/card-fullscreen': 'dist/js/tabler-card-fullscreen.js',
  '/char-count': 'dist/js/tabler-char-count.js',
  '/clipboard': 'dist/js/tabler-clipboard.js',
  '/colorpicker': 'dist/js/tabler-colorpicker.js',
  '/combobox': 'dist/js/tabler-combobox.js',
  '/confetti': 'dist/js/tabler-confetti.js',
  '/countup': 'dist/js/tabler-countup.js',
  '/datatable': 'dist/js/tabler-datatable.js',
  '/datepicker': 'dist/js/tabler-datepicker.js',
  '/dropzone': 'dist/js/tabler-dropzone.js',
  '/input-mask': 'dist/js/tabler-input-mask.js',
  '/lightbox': 'dist/js/tabler-lightbox.js',
  '/number-input': 'dist/js/tabler-number-input.js',
  '/otp-input': 'dist/js/tabler-otp-input.js',
  '/password-toggle': 'dist/js/tabler-password-toggle.js',
  '/phone-input': 'dist/js/tabler-phone-input.js',
  '/player': 'dist/js/tabler-player.js',
  '/range-slider': 'dist/js/tabler-range-slider.js',
  '/rating': 'dist/js/tabler-rating.js',
  '/select-all': 'dist/js/tabler-select-all.js',
  '/signature': 'dist/js/tabler-signature.js',
  '/sortable': 'dist/js/tabler-sortable.js',
  '/sparkline': 'dist/js/tabler-sparkline.js',
  '/strength': 'dist/js/tabler-strength.js',
  '/switch-icon': 'dist/js/tabler-switch-icon.js',
  '/time-ago': 'dist/js/tabler-time-ago.js',
  '/tour': 'dist/js/tabler-tour.js',
  '/typed': 'dist/js/tabler-typed.js',
  '/theme': 'dist/js/tabler-theme.js',
  '/map': 'dist/js/tabler-map.js',
  '/vector-map': 'dist/js/tabler-vector-map.js',
  '/maps/world': 'dist/js/maps/world.js',
}

const errors = []

for (const [subpath, expected] of Object.entries({ ...legacy, ...entries })) {
  const specifier = pkg.name + subpath
  try {
    const resolved = relative(coreDir, realpathSync(require.resolve(specifier)))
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

if (errors.length) {
  console.error(`check-exports: ${errors.length} problem(s) with "exports" in package.json:\n  ${errors.join('\n  ')}`)
  process.exit(1)
}

console.log(`check-exports: OK — ${Object.keys(legacy).length} paths from before the map and ${Object.keys(entries).length} entry points resolve`)
