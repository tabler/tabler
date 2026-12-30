// Guards the runtime layout switches: the theme script writes data-bs-* on
// <html>, and these selectors are the only thing that turns those attributes
// into a layout. They are easy to break silently — a renamed class in the
// markup, a lost :has() guard, or a rule that stops beating the folded
// --sidebar-width declaration — and nothing else in the suite would notice.
import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildStylesheet } from '../../../.build/stylesheet-pipeline.ts'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { css } = (await buildStylesheet(path.join(scssDir, 'tabler.scss'))).expanded

/** Collapses whitespace so a selector can be matched regardless of line breaks. */
const flat = css.replace(/\s+/g, ' ')

describe('container width', () => {
  it('keeps the class and the attribute route on the same rule', () => {
    expect(flat).toContain('.layout-fluid .xl\\:container, html[data-bs-layout=fluid] .xl\\:container, .layout-fluid .container-xl, html[data-bs-layout=fluid] .container-xl { max-width: 100%; }')
    expect(flat).toContain('.layout-boxed, html[data-bs-layout=boxed] body {')
  })

  it('leaves the fixed-width containers alone in the fluid layout', () => {
    expect(flat).toContain('html[data-bs-layout=fluid] .container:not(.container-slim, .container-tight, .container-narrow) { max-width: 100%; }')
    expect(flat).not.toMatch(/layout=fluid\] \.container-(slim|tight|narrow)/)
    expect(flat).not.toContain('.layout-fluid [class')
  })

  it('contains the boxed frame so a fixed sidebar stays inside it', () => {
    expect(flat).toContain('html[data-bs-layout=boxed] body .page { contain: layout;')
  })
})

describe('sticky navbar', () => {
  it('sticks the navbar', () => {
    expect(flat).toContain('html[data-bs-navbar=sticky] .page > .navbar { position: sticky; top: 0; z-index: 1020; }')
  })
})

const HORIZONTAL = 'html:not([data-bs-navbar-position=vertical]):not([data-bs-navbar-position=combined]) .page:has(> [class*=navbar-expand])'
// A plain `.sidebar` expands at lg, so it shares the selector of that breakpoint.
const SIDEBAR_LG = '.sidebar:is(.lg\\:sidebar-expand, :not([class*=sidebar-expand]))'

describe('navbar position', () => {
  it('hides the sidebar when the attribute is absent, which is the horizontal default', () => {
    expect(flat).toContain(`${HORIZONTAL} > .sidebar, ${HORIZONTAL} > .sidebar + .navbar:not([class*=navbar-expand]) { display: none; }`)
  })

  it('drops the sidebar offset from the page with no sidebar on it, including the two-row navbar menu row', () => {
    expect(flat).toContain(`${HORIZONTAL} > .navbar, ${HORIZONTAL} > .page-wrapper, ${HORIZONTAL} > [class*=navbar-expand] { --tblr-sidebar-width: 0px; --tblr-sidebar-gap: var(--tblr-navbar-margin, 0px); }`)
  })

  it('hides the navbar in the vertical position', () => {
    expect(flat).toContain('html[data-bs-navbar-position=vertical] .page:has(> .sidebar) > [class*=navbar-expand] { display: none; }')
  })

  it('comes after the folded sidebar rule, so the two agree on --sidebar-width', () => {
    expect(flat.indexOf('html[data-bs-sidebar^=folded]')).toBeLessThan(flat.indexOf('html:not([data-bs-navbar-position=vertical])'))
  })

  it('offsets the two-row navbar menu row, not just its header, next to the sidebar', () => {
    for (const sidebar of ['.sidebar.sidebar-expand', SIDEBAR_LG]) {
      expect(flat).toContain(`${sidebar} ~ .navbar, ${sidebar} ~ [class*=navbar-expand], ${sidebar} ~ .page-wrapper { margin-inline-start: calc(var(--tblr-sidebar-width) + var(--tblr-sidebar-gap, 0px)); }`)
    }
  })

  it('gives the folded class route its own --sidebar-width copy on the menu row too', () => {
    const folded = '.sidebar:is(.sidebar-folded, .sidebar-folded-hover)'
    expect(flat).toContain(`${folded} ~ .page, ${folded} ~ .page-wrapper, ${folded} ~ .navbar, ${folded} ~ [class*=navbar-expand] { --tblr-sidebar-width: var(--tblr-sidebar-folded-width); }`)
  })
})

describe('sidebar', () => {
  it('shares no selector with the navbar', () => {
    expect(flat).not.toMatch(/\.navbar[\w-]*[^,{]*\.sidebar[^,{]*\{|navbar-vertical|navbar-folded/)
  })

  it('tells the Offcanvas plugin when it is a drawer', () => {
    expect(flat).toMatch(/@media \(max-width: 991\.98px\) \{ \.sidebar:is\(\.lg\\:sidebar-expand, :not\(\[class\*=sidebar-expand\]\)\) \{ --tblr-sidebar-drawer: 1;/)
  })

  it('colors the link of the active item', () => {
    expect(flat).toContain('.sidebar-nav .nav-item.active > .nav-link { color: var(--tblr-sidebar-active-color); }')
  })

  it('crops a brand wider than the folded rail', () => {
    expect(flat).toMatch(/\.sidebar-brand \{ flex-shrink: 1; min-width: 0; overflow: hidden; \}/)
  })

  it('hides a server-rendered open menu of the folded rail, but not a submenu opened by the Menu plugin', () => {
    expect(flat).toContain('html[data-bs-sidebar^=folded] .sidebar .nav-item > .menu.show:not([data-bs-popper]):not([data-tblr-popper]) { display: none; }')
    expect(flat).not.toContain('.sidebar .menu.show:not(')
  })

  it('keeps the trigger of a submenu, a button, as wide as the menu', () => {
    expect(flat).toMatch(/\.sidebar-body \.menu \.menu-item \{ display: flex; width: 100%;/)
  })

  it('stays out of the fade of a plain dialog', () => {
    expect(flat).toContain('dialog:where(:not(.dialog, .sidebar, [class*=offcanvas]))')
  })
})

describe('sidebar in the boxed frame', () => {
  const page = 'html[data-bs-layout=boxed] body .page >'
  const radius = 'var(--tblr-sidebar-border-radius, var(--tblr-theme-boxed-border-radius))'

  it('rounds the corners on its own side, and not those of an open drawer', () => {
    expect(flat).toContain(`${page} .sidebar:not([open], .sidebar-end) { border-start-start-radius: ${radius}; border-end-start-radius: ${radius}; }`)
    expect(flat).toContain(`${page} .sidebar-end:not([open]) { border-start-end-radius: ${radius}; border-end-end-radius: ${radius}; }`)
  })
})

describe('navbar theme', () => {
  it('gives whichever navigation shows the dark color mode', () => {
    expect(flat).toMatch(/html\[data-bs-navbar-theme=dark\] \.page > \.navbar[^{]*\{[^}]*color-scheme: dark/)
    expect(flat).toMatch(/html\[data-bs-navbar-theme=dark\] \.page > \.sidebar[^{]*\{[^}]*color-scheme: dark/)
  })

  it('gives each navigation its own dark variables', () => {
    // Sass merges the extend into `.navbar[data-bs-theme=dark]` and into
    // `.sidebar[data-bs-theme=dark]`.
    expect(flat).toMatch(/html\[data-bs-navbar-theme=dark\] \.page > \.navbar[^{]*\{[^}]*--tblr-navbar-color/)
    expect(flat).toMatch(/html\[data-bs-navbar-theme=dark\] \.page > \.sidebar[^{]*\{[^}]*--tblr-sidebar-color/)
  })

  it('paints the primary variant on the primary color with the dark palette', () => {
    expect(flat).toMatch(/html\[data-bs-navbar-theme=primary\] \.page > \.navbar[^{]*\{ --tblr-navbar-bg: var\(--tblr-primary\); --tblr-navbar-border-color: transparent;/)
    // Its own text follows the primary color's foreground, not the dark palette.
    expect(flat).toMatch(/html\[data-bs-navbar-theme=primary\] \.page > \.navbar[^{]*\{[^}]*--tblr-navbar-color: var\(--tblr-primary-fg\)/)
    expect(flat).toMatch(/html\[data-bs-navbar-theme=primary\] \.page > \.navbar[^{]*\{[^}]*color-scheme: dark/)
    expect(flat).toMatch(/html\[data-bs-navbar-theme=primary\] \.page > \.sidebar \{ --tblr-sidebar-bg: var\(--tblr-primary\); --tblr-sidebar-border-color: transparent; --tblr-sidebar-color: var\(--tblr-primary-fg\)/)
    expect(flat).toMatch(/html\[data-bs-navbar-theme=primary\] \.page > \.sidebar[^{]*\{[^}]*color-scheme: dark/)
  })
})
