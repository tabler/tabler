#!/usr/bin/env node
// Checks that the built package loads and renders on a server, where there is no
// `document`: `@tabler/core` reads it on import, so it may load only in the browser.
// Needs `pnpm run build` first.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { createServer } from 'vite'

assert.equal(typeof document, 'undefined')

const server = await createServer({ root: fileURLToPath(new URL('..', import.meta.url)), configFile: false, plugins: [svelte()], appType: 'custom', logLevel: 'error', server: { middlewareMode: true, ws: false } })
try {
  const { render } = await server.ssrLoadModule('svelte/server')
  const { default: App } = await server.ssrLoadModule('/.build/ssr.svelte')
  const html = render(App).body.replace(/<!--.*?-->/g, '')

  assert.match(html, /<button type="button" class="btn btn-primary">\s*Save\s*<\/button>/)
  assert.match(html, /class="dropdown-menu"/)
  assert.match(html, /aria-label="Zamknij"/)
  assert.doesNotMatch(html, /In the browser only/)
} finally {
  await server.close()
}

console.log('check-ssr: OK — the package renders without a document')
