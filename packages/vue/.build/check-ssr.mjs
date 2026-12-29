#!/usr/bin/env node
// Checks that the built package loads and renders on a server, where there is no
// `document`: `@tabler/core` reads it on import, so it may load only in the browser.
// Needs `pnpm run build` first.
import assert from 'node:assert/strict'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { App, Button, CloseButton, Dropdown, DropdownItem, DropdownMenu, DropdownToggle, Modal, ModalBody, Tooltip } from '../dist/index.js'

assert.equal(typeof document, 'undefined')

const app = createSSRApp(() => [
  h(App, { config: { theme: { mode: 'dark' }, labels: { close: 'Zamknij' } } }, () => h(CloseButton)),
  h(Tooltip, { content: 'Tip' }, () => h(Button, { color: 'primary' }, () => 'Save')),
  h(Dropdown, null, () => [h(DropdownToggle, null, () => 'Actions'), h(DropdownMenu, null, () => h(DropdownItem, null, () => 'Edit'))]),
  h(Modal, { open: true }, () => h(ModalBody, null, () => 'In the browser only')),
])
const html = (await renderToString(app)).replace(/<!--.*?-->/g, '')

assert.match(html, /<button type="button" class="btn btn-primary">Save<\/button>/)
assert.match(html, /class="dropdown-menu"/)
assert.match(html, /aria-label="Zamknij"/)
assert.doesNotMatch(html, /In the browser only/)

console.log('check-ssr: OK — the package renders without a document')
