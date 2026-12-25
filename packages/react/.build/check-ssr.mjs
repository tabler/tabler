#!/usr/bin/env node
// Checks that the built package loads and renders on a server, where there is no
// `document`: `@tabler/core` reads it on import, so it may load only in the browser.
// Needs `pnpm run build` first.
import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { App, Button, CloseButton, Dropdown, DropdownItem, DropdownMenu, DropdownToggle, Modal, ModalBody, Tooltip } from '../dist/index.js'

assert.equal(typeof document, 'undefined')

const html = renderToString(
  h(
    App,
    { config: { theme: { mode: 'dark' }, labels: { close: 'Zamknij' } } },
    h(CloseButton),
    h(Tooltip, { content: 'Tip' }, h(Button, { color: 'primary' }, 'Save')),
    h(Dropdown, null, h(DropdownToggle, null, 'Actions'), h(DropdownMenu, null, h(DropdownItem, null, 'Edit'))),
    h(Modal, { open: true, onOpenChange() {} }, h(ModalBody, null, 'In the browser only')),
  ),
)

assert.match(html, /<button class="btn btn-primary" type="button">Save<\/button>/)
assert.match(html, /class="dropdown-menu"/)
assert.match(html, /aria-label="Zamknij"/)
assert.doesNotMatch(html, /In the browser only/)

console.log('check-ssr: OK — the package renders without a document')
