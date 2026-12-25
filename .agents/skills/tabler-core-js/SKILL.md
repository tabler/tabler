---
name: tabler-core-js
description: >-
  Work on the framework's own JavaScript in `core/js/` — the `tabler.js` and `tabler-theme.js` bundles, the vendored Bootstrap component port, and their browser tests. Use when a Tabler behaviour needs adding or fixing (a `data-bs-toggle` handler, the theme switcher, a plugin initialiser), when a Bootstrap component's
  JS misbehaves, and before changing anything under `core/js/src/`. Not for demo-page scripts — that is the `tabler-astro-scripts` skill.
metadata:
  internal: true
---

# The framework JavaScript

`core/js` builds the bundles listed in `core/bundles.json`, the Bundle manifest. Everything here is public API and is bound by a size budget.

## 1. Entry points

| Entry                | Ships as                           | Holds                                                                        |
| -------------------- | ---------------------------------- | ---------------------------------------------------------------------------- |
| `js/tabler.ts`       | `tabler.js` / `.esm.js` (+ `.min`) | plugin initialisers, the Bootstrap components, the `tabler` helper namespace |
| `js/tabler-theme.ts` | `tabler-theme.js` (+ variants)     | the colour-mode/theme switcher only                                          |
| `js/tabler-map.ts`   | `tabler-map.js` (+ variants)       | the `MapView` component, as an add-on that extends the `tabler` global       |
| `js/tabler-core.ts`  | `tabler-core.js` (+ variants)      | the Core bundle: `tabler.js` without the plugins                             |
| `js/tabler-<plugin>.ts` | `tabler-<plugin>.js` (+ variants) | a Plugin bundle: one plugin of `tabler.js` as its own file, one per plugin |

`tabler-map.js` is loaded after `tabler.js`, and only on pages with a map: a component that few pages use goes in an add-on bundle like this one, not in `tabler.js`. Its row in `core/bundles.json` has `kind: addon`, so its UMD build adds its exports to the existing `tabler` global instead of creating one.

A page loads either `tabler.js`, or `tabler-core.js` and the Plugin bundles it needs. `tabler.js` stays the sum of the two, and `js/tests/unit/entry-points.spec.ts` checks that every export of the Core bundle and of a Plugin bundle is the same object `tabler.ts` exports.

- **The Core bundle only grows.** Nothing may leave `js/tabler-core.ts` once it has shipped: a page that loads it alone would lose that export. So it holds the Bootstrap components, their Tabler defaults (`dropdown`, `tooltip`, `popover`, `tab`, `toast`, `sidebar`), the theme and `init()` / `dispose()`, and no plugin class.
- **Every plugin has a Plugin bundle.** A new plugin needs one: an entry file that imports the module and re-exports its class and config types (`js/tabler-datepicker.ts`), a row with `kind: plugin` in `core/bundles.json`, an `exports` entry in `core/package.json` (`./datepicker`), a line in `core/.build/check-exports.mjs`, four size limits and a row in the table on the Installation docs page. The module stays imported from `js/tabler.ts` too.
- **A plugin that uses another plugin** lists that plugin's bundle under `needs` in its manifest row (`tabler-phone-input` needs `tabler-combobox`); `pnpm run test:build` fails without it. Its bundle then carries no copy: the UMD build takes the class from the plugin registry, so the needed bundle is loaded first, and the ES module build imports the needed bundle's file. The Bootstrap components of the Core bundle are taken from the registry the same way, with no `needs` (`core/.build/needed-plugins.mts`). A library such as Popper is still copied into each UMD Plugin bundle that uses it.
- **Two copies of one plugin.** The UMD build of an add-on or a Plugin bundle carries its own copy of the base (`BaseComponent`, `EventHandler`), and `tabler.js` carries every plugin. When two bundles bring the same plugin, `registerPlugin` keeps the first copy and skips the second, by `NAME`. So two different plugins must never share a `NAME`, and the page gets a console warning.
- **The Shared module.** The ES module builds of the Core bundle and the Plugin bundles come from one vite run with several entries, which moves every module two of them use into `tabler-base.esm.js`. That includes Popper and `Tooltip`, which the Core bundle shares with a few plugins. Each of them imports it; the `.esm.min.js` files import `tabler-base.esm.min.js`. The add-ons and `tabler.esm.js` stay single files.

`tabler-theme.js` is loaded right after `<body>` and **not deferred**, so the chosen theme applies before the first paint. It stays tiny on purpose (bundlewatch: 1 kB raw, 800 B minified) — do not add anything to it that is not needed before paint.

## 2. `js/src/bootstrap/**` is a port, not our code

That directory is Bootstrap's JavaScript rewritten in TypeScript, MIT headers kept, `VERSION = '5.3.8'`. Treat it as vendored:

- Fix bugs the way upstream did, and keep the file's structure recognisable against `twbs/bootstrap`. Gratuitous restructuring makes the next upstream sync expensive.
- `js/src/bootstrap.ts` is the single source of truth for what is exported and for the `bootstrap` namespace object.
- A new or reworked component class follows the `tabler-bootstrap-component` skill (file order, typed config, Data API).
- Coverage is configured to measure exactly this directory (`js/src/bootstrap/**`), and `js/tests/unit/*.spec.ts` mirrors upstream's suite — a change here is expected to come with its test.

## 3. Tabler's own modules

Modules directly in `js/src/*.ts` (`autosize`, `countup`, `dropdown`, `input-mask`, `popover`, `sortable`, `switch-icon`, `tab`, `toast`, `tooltip`) are **side-effect initialisers**: importing them from `tabler.ts` wires the behaviour. The pattern is a `data-bs-toggle` query at import time:

```ts
// js-docs-start switch-icon-init
const switchesTriggerList: HTMLElement[] = [].slice.call(document.querySelectorAll<HTMLElement>('[data-bs-toggle="switch-icon"]'))
switchesTriggerList.map(function (switchTriggerEl: HTMLElement) {
  switchTriggerEl.addEventListener('click', (e: MouseEvent) => {
    const active = switchTriggerEl.classList.toggle('active')
    switchTriggerEl.setAttribute('aria-pressed', active ? 'true' : 'false')
  })
})
// js-docs-end switch-icon-init
```

- Every attribute a module reads must also work with the `data-tblr-*` prefix. See section 4.
- Keep the accessible state in sync with the class (`aria-pressed`, `aria-expanded`), as above.
- A new module must be imported from `js/tabler.ts`, or it never ships.
- There is no shared colour helper: demo charts resolve `--tblr-*` colours to hex in `shared/components/demo/Chart.astro`.

## 4. `data-bs-*` and the `data-tblr-*` alias

Since 1.5 every attribute a user writes works with both prefixes: `data-bs-toggle="modal"` and `data-tblr-toggle="modal"` do the same. Markup, examples and docs keep `data-bs-*`. Switching the markup and removing `data-bs-*` waits for 2.0, so never drop the `bs` spelling.

`Manipulator` (`bootstrap/dom/manipulator.ts`) is the only module that knows the two prefixes, and `tblr` wins when an element has both. Never write `data-tblr-` yourself; `data-attribute-alias.spec.ts` fails when a module does. When you add or change an attribute:

- **Selectors**: `Manipulator.dataSelector('toggle', 'name')`, or `Manipulator.dataSelector('value')` for any value. It returns one `:is(...)` compound, so join it with other parts: `` `.dropdown-item${Manipulator.dataSelector('value')}:not(.disabled)` ``. This covers `registerPlugin`, `eventActionOnPlugin`, `closest`, `matches` and delegated `EventHandler.on` selectors.
- **Options and config**: `Manipulator.getDataAttribute(s)` or `Config._mergeConfigObj`. They convert types (`"true"` becomes `true`).
- **Direct reads**: `Manipulator.getAttribute(element, 'key')` for the value as written, `Manipulator.hasAttribute(element, 'key')` for presence. Do not use `getAttribute('data-bs-…')` or `dataset.bsX`: they see one prefix only.
- **Targets**: `SelectorEngine.getElementFromSelector`.
- **Triggers**: declare them in the `triggers` of the Plugin's Registration (`tabler-bootstrap-component`, section 5). `triggers.spec.ts` then checks both spellings for you.
- **Writes**: `Manipulator.setDataAttribute`. It writes `data-bs-*`, which the CSS keys on (`data-bs-popper`, `data-bs-strength`), unless the element already carries the `tblr` spelling. A literal `setAttribute('data-bs-…')` on an element the JS creates itself is fine.
- **`<html>` settings** (`data-bs-theme`, `-layout`, `-sidebar`, `-navbar-*`) are `data-bs-*` only. Do not add an alias there without a decision.
- **Test**: add a case that builds the markup with `data-tblr-*` and checks that the instance is created and works (see `data-toggle-init.spec.ts`, `combobox.spec.ts`). `data-attribute-alias.spec.ts` already checks that every Registration selector has both prefixes.

## 5. Published types and entry points

`pnpm run js:types` writes the declarations to `dist/types`, then `.build/strip-private-types.ts` removes every `_underscore` class member from them. So a name that starts with `_` is private for users and free to change, and a member users should call must not start with `_`. The sources keep the members: components still reach each other's internals.

`exports` in `core/package.json` lists the entry points (`.`, `./theme`, `./map`, `./vector-map`, `./maps/*`). The patterns below them keep every path from before the map working, with and without a file extension. Do not remove them, and keep `"./*": "./*"` last.

- A new bundle gets an entry in `exports` with `types`, `module` and `default`, a line in `.build/check-exports.mjs`, and an import in `js/tests/types/published.ts`.
- `pnpm --filter @tabler/core test:exports` (after a build) resolves the old paths and the entry points with Node. Run it with plain `node`: `tsx` adds file extensions by itself and hides a broken map.
- `pnpm --filter @tabler/core test:types` compiles `js/tests/types/` against `dist/types` through `exports`.

## 6. Docs markers

`js-docs-start <name>` / `js-docs-end <name>` mark the snippet a documentation page shows for that behaviour (`docs/components/CodeDocs.astro`, `docs/lib/llms.ts`). Keep the marked region self-contained and copy-pasteable, and check who references the name before renaming it.

## 7. Tests

Tests run in a **real browser** — vitest browser mode with Playwright Chromium, not jsdom:

```bash
pnpm --filter @tabler/core test:js
pnpm --filter @tabler/core test:js:watch
pnpm --filter @tabler/core test:js:coverage
```

- `js/tests/unit/**/*.spec.ts` — behaviour, using `js/tests/helpers/fixture.ts` to mount markup.
- `js/tests/visual/*.html` — pages for looking at a component by hand.
- `TEST_BROWSER=firefox`, `webkit` or `webkit-mobile` (the touch screen and viewport of an iPhone) in front of `test:js` runs the specs in another browser. In CI the same run is the manual **Browser tests** workflow (Actions → Run workflow); pull requests only test Chromium.
- The first run needs Playwright's browser installed; if it fails on a missing binary, install it rather than switching the config to jsdom.

## 8. Build and budget

`core/.build/build-js.ts` builds every bundle of `core/bundles.json`: `vite` builds the entry as a library in `es` + `umd`, then terser produces the `.min` variants with source maps. The Core bundle and the Plugin bundles get only their UMD build from that run; one more run builds their ES modules together with the Shared module (section 1).

A new bundle is one row in `core/bundles.json` (`name`, `kind`, `cdn`, `addedIn`), an entry file `js/<name>.ts`, four size limits in `core/package.json` and, for a `cdn` bundle, `pnpm run generate:sri` after the release that ships it. `pnpm run test:build` fails when one of these is missing. Only a `cdn` bundle can be handed out as a CDN tag in the docs (`shared/lib/cdn-snippets.ts`).

Sizes are enforced:

| File                      | Limit |
| ------------------------- | ----- |
| `dist/js/tabler.js`       | 64 kB |
| `dist/js/tabler.min.js`   | 48 kB |
| `dist/js/tabler-theme.js` | 1 kB  |

```bash
pnpm --filter @tabler/core build
pnpm run bundlewatch
```

Prefer a small dependency-free implementation over pulling a package in: every kilobyte here lands on every Tabler page.

## 9. Checklist

- [ ] New module imported from `js/tabler.ts` (or deliberately kept out of the bundle); nothing removed from `js/tabler-core.ts`
- [ ] `data-bs-*` attribute API unchanged, and every new selector or attribute read also accepts `data-tblr-*`, with a test; accessible state updated with the class
- [ ] No export, option or event removed or renamed, and no new throw on input that used to work (`tabler-backward-compat`)
- [ ] Bootstrap-port changes stay close to upstream and come with a `js/tests/unit` spec
- [ ] `js-docs-*` markers intact and self-contained
- [ ] `pnpm --filter @tabler/core test` (js + scss) clean
- [ ] `pnpm run type-check` and `pnpm run lint:prettier` clean
- [ ] `pnpm --filter @tabler/core test:types` clean when an export, a config type or a public signature changed
- [ ] `pnpm --filter @tabler/core test:exports` clean when `exports`, a bundle or a file under `dist/js` changed
- [ ] `pnpm run bundlewatch` within budget, or the new limit justified in the PR
- [ ] Docs page updated and changeset written
