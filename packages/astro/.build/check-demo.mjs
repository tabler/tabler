#!/usr/bin/env node
// Checks the built demo site, which imports the package only through its public paths.
// Runs after `astro build --root demo` (`pnpm run test:demo`).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const html = readFileSync(new URL('../demo/dist/index.html', import.meta.url), 'utf8')

assert.match(html, /class="btn btn-primary"/)
assert.match(html, /class="card"/)
assert.match(html, /class="form-control/)
assert.match(html, /<svg [^>]*class="icon/, 'icons are inlined')
assert.match(html, />PK\s*</, 'an avatar without a photo shows the initials')
assert.match(html, /url\(https:\/\/example\.com\/jeffie\.jpg\)/, 'a full photo URL is kept as it is')
assert.ok(html.indexOf("getElementById('send')") > html.indexOf('</main>'), 'captured scripts render through PageScripts')

console.log('check-demo: OK — the demo site builds from the public imports')
