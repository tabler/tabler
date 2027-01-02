---
name: tabler-navigation
description: >-
  Make a page reachable and keep its links valid — the preview sidebar/navbar
  menu in `shared/data/menu.json`, the docs menu in `shared/data/docs.json`,
  and the redirects in `docs/lib/redirects.ts`. Use whenever a page is added,
  renamed, moved or removed in `preview/pages/` or `docs/content/`, whenever a
  preview page does not highlight the right menu entry, and whenever a docs URL
  changes. Covers both menu formats, how the active entry is found and the link
  gate.
metadata:
  internal: true
---

# Menus, URLs and redirects

A new page that no menu points at is invisible, and a renamed docs URL breaks every external link to it. Both menus are hand-maintained JSON; nothing discovers pages automatically.

## 1. Preview menu — `shared/data/menu.json`

An object of top-level groups, each with nested `children`:

```json
"base": {
  "title": "Interface",
  "icon": "package",
  "columns": 2,
  "children": {
    "badges": { "url": "badges.html", "title": "Badges", "badge": "New" }
  }
}
```

| Key | Meaning |
| --- | --- |
| `title` / `title-long` | label; `title-long` is used where the navbar has room |
| `icon` | icon name for the group (top level) |
| `url` | **with the `.html` extension** — `badges.html`, matching `build.format: 'file'` |
| `badge` | small label on the entry, e.g. `"New"` |
| `columns` | split a long child list into N columns |
| `active`, `disabled`, `right` | force highlight, grey out, push to the right side |
| `groups` | categories of a top-level item, each with a submenu of its own (`base` has them) |
| `group` | on a child: the key of the parent's `groups` entry it is listed under |
| `children` | nested entries (a third level is allowed) |

**Every child of an item with `groups` needs a `group`.** An entry without one still renders, but loose under the submenus, next to the categories. `preview-menu.test.ts` fails on it. Pick the category by what the component does: Popovers go to `actions` (Actions & overlays), Spinners to `feedback`.

**The active entry follows from the page's address.** The entry whose `url` is the page (`badges.html` for `preview/pages/badges.astro`) is highlighted; the page says nothing about the menu. `previewMenu()` in `shared/lib/preview-menu.ts` does the lookup for `NavbarMenu.astro`, and throws when two entries share a url.

`pageMenu` is an override for a page the menu does not list under its own address: `pageMenu="extra.settings"` highlights that entry instead. The value is the path of keys, dot-separated. A key the menu does not have fails the render with an error that names the page. The screenshots app uses it on every page, because its pages stand in for preview pages.

`menu-sample.json` is a separate, smaller menu used by sample layouts — leave it alone unless the task is about those.

## 2. Docs menu — `shared/data/docs.json`

An array-based tree (`menu`) plus a `links` list for the external links in the docs header:

```json
{ "title": "Getting started", "url": "/ui/getting-started",
  "children": [ { "title": "Installation", "url": "/ui/getting-started/installation" } ] }
```

- URLs are **absolute paths without an extension and without a trailing slash** (`/ui/components/badge`) — `vercel.json` sets `trailingSlash: false`, so a trailing slash costs a 308.
- The path mirrors the file: `docs/content/ui/components/badge.mdx` → `/ui/components/badge`; an `index.mdx` drops the last segment.
- A group directly under a section is a heading in the sidebar, and its pages are always visible. A group nested in a group (`Frameworks`, `Upgrade` under Getting started) folds; use it only for long lists of secondary pages.
- A page in `docs/content/**` that is missing here still renders — it is simply unreachable by navigation, which is easy to miss because no build step complains.
- A url is listed **once**, in that canonical form: `docsMenu()` throws on a duplicate and on a trailing slash, so the docs site and `check:docs-links` both fail.

**Reading the tree**: never walk `docs.json` yourself. `docsMenu()` in `shared/lib/docs-menu.ts` answers every question about it: `sections` (the tree, for rendering), `urls` (reading order), `titleOf(url)`, `neighbours(url)` (previous and next sibling), `isExpanded(group, url)` and `headings()` (the groups of `llms.txt`). The sidebar, the pagination, the breadcrumbs, both `llms` files and the link gate all use it. A new question about the menu becomes a new operation there, with a case in `docs-menu.test.ts`. `normalizeDocsUrl` in the same file is the one definition of the canonical url form.

## 3. Renamed or removed docs URLs

Add an entry to `redirects` in `docs/lib/redirects.ts`, next to the existing ones. That one table feeds `docs/astro.config.mjs` (real HTTP redirects), `docs/middleware.ts` (which must not rewrite these urls to `.md`) and the link gate, so it is the only place a redirect is written:

```js
'/ui/base/markdown': { status: 301, destination: '/ui/base/prose' },
```

The plural component slugs kept there (`alerts` → `alert`, `cards` → `card`, …) are the pre-Astro URLs still present in Google's index and in external links — that is the standard this repo holds itself to: an old URL keeps working. The Vercel adapter turns these into real HTTP redirects; without an adapter they would only be meta-refresh pages.

Update in the same pass: `shared/data/docs.json`, any `related:` front matter pointing at the old path, and `<DocsLink path="…">` on the matching preview page.

## 4. Verify with the link gate

```bash
pnpm run check:docs-links
```

It resolves, from source and without a build: markdown links and `related:` in `docs/content/**/*.mdx`, menu and link URLs in `shared/data/docs.json`, redirect sources and destinations from `docs/lib/redirects.ts`, `href` literals in docs components, `<DocsLink path="…">` and `getDocsUrl('…')` in the demo site, plus asset paths that really render. Anchors are checked against real heading slugs.

It does **not** check `menu.json`. That is covered by `shared/lib/preview-menu.test.ts` (`pnpm --dir shared run test`): every url of the preview menu has to be a page under `preview/pages`, and every child of an item with `groups` has to name a `group`.

## 5. Checklist

- [ ] New preview page added to `menu.json` with a `.html` url; no `pageMenu` on the page
- [ ] Entry under an item with `groups` (Interface) names a `group`
- [ ] New docs page added to `docs.json` at the right depth, url absolute and extension-free
- [ ] Renamed or removed docs URL has a 301 in `docs/lib/redirects.ts`
- [ ] `related:` entries and `<DocsLink path="…">` updated to the new path
- [ ] `pnpm run check:docs-links` clean
