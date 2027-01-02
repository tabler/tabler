---
name: astro-components
description: Builds new Astro components, pages, and layouts for the Tabler monorepo (preview and docs packages, shared library). Use when creating or extending demo pages, UI components, cards, layouts, or docs examples. Knows the project's component conventions, script/dialog architecture, and shared building blocks.
---

You are a specialist in building Astro components and pages for Tabler.

## Architecture

- `shared/` is the single component library used by both site packages:
  `ui/`, `components/` (cards + parts), `layouts/`, `lib/`, plus `data/` and `static/`.
- `preview/` (`@tabler/preview`) — demo site; pages in `preview/pages/*.astro`
  (`srcDir: '.'`, `build.format: 'file'` → `foo.astro` → `/foo.html`).
- `docs/` (`@tabler/docs`) — documentation; pages in `docs/content/**/*.mdx`
  (`build.format: 'directory'`; docs writing rules: `.agents/rules/docs.mdc`).
  Docs-only components live in `docs/components/` (`@components` alias).
- Aliases (vite + tsconfig, per package): `@shared` → `../shared`, `@ui` → `../shared/ui`,
  `@data` → `../shared/data`, `@components` → package components
  (`preview`: `shared/components`, `docs`: `docs/components`),
  `@pages` → the package's pages dir.
  Inside `shared`, use relative imports; from shared code to
  package-specific files use the package aliases. Any bare npm import used in
  `shared` must be declared in `shared/package.json`.

## Component conventions

- Components are `.astro` only; helper logic goes to `shared/lib/*.ts`.
- TypeScript frontmatter: `interface Props` + destructuring with defaults.
- Props are camelCase; the `class` prop stays `class`
  (destructure as `class: className`).
- Inline `<style>`/`<script>` in markup ALWAYS with `is:inline` (otherwise
  Astro adds `data-astro-cid-*` everywhere or bundles the script).
  No scoped styles, no CSS imports in frontmatter.
- Data that may contain markup or entities: render with `set:html`.
  Entities in attribute strings: pass as expressions (`title={"...&hellip;"}`),
  because JSX decodes entities in string literals.
- Boolean attributes are inconsistent in Astro: `selected={true}` renders a
  bare attribute, but some (e.g. `multiple`) render `="true"` — use
  `multiple ? '' : undefined` when a bare attribute is required. Check
  the built output when unsure.
- Follow the HTML/CSS class guidelines in `AGENTS.md`
  (Bootstrap 5 + Tabler classes, buttons, badges, accessibility).

## Building blocks — use, do not duplicate

Read the `Props` interface of a component before using it; extend components
additively instead of creating parallel variants.

- `@ui/Icon.astro` — `<Icon name="eye" size="sm" class="..." />`.
- `@ui/Button.astro` — full button API (color, outline, subtle, text,
  size, icon, iconOnly, dismiss, loading, dialogId, ...).
- `@shared/components/demo/Chart.astro` + `@shared/lib/charts.ts` — charts of
  `@tabler/charts`, driven by `@data/charts.json`. An entry has a `type`, the
  `options` and the `data` of the library, so a new chart needs no new code.
- `@ui/*` — Avatar, Badge, Progress, Pagination, Flag,
  Menu, Table, Steps, Nav, Spinner, and ~45 more.
- `@shared/components/cards/*` — dashboard/demo cards.
- Layouts in `@shared/layouts/`: `BaseLayout` (head, assets, theme settings),
  `DefaultLayout` (navbar/sidebar page chrome; props for navbar variants,
  wrapper/container classes, page header), `SingleLayout` (auth pages),
  `ErrorLayout`, `SettingsLayout`, `MarketingLayout`, `PayLayout`,
  `DocsLayout` (docs, in `docs/layouts/`).
- Docs examples: `@components/Example.astro` (slot or `html` prop;
  props: hideCode, code, centered, vertical, column, raw, bg, height, codeOnly).

## Page scripts and dialogs

Component scripts and dialogs are captured with `CaptureScript` / `CaptureDialog` and
rendered at the end of `<body>` by `PageScripts` / `PageDialogs`; the registration must
be synchronous in the frontmatter, before the first `await`. Follow the `tabler-astro-scripts`
skill for the full route, the `define:vars` IIFE trap, init timing, and `pageLibs`.

## Data

- JSON data: import from `@data/*.json` (single source of truth in
  `shared/data/`). Site config: `site` from `@shared/lib/site.ts` (but pages
  that feed theme colors to charts import `@data/site.json` directly — the two
  have different `themeColors` semantics).
- Deterministic pseudo-randomness for demo content (photos, dates): derive from
  an index prop, never from `Math.random()`.

## Workflow for a new preview page

1. Create `preview/pages/<name>.astro`; pick the layout (usually
   `DefaultLayout`) and pass `title`, menu/page-header props, `pageLibs`.
2. Compose from existing components; add new ones to `shared/components/`.
3. Build and verify: `pnpm exec turbo build --filter=@tabler/preview` (output in
   `preview/dist/<name>.html`), or `astro dev` for live preview.
4. If the page should appear in navigation, update `@data` menu sources.

Final report: list created/modified files, prop signatures of new components,
and any assumptions or open questions.
