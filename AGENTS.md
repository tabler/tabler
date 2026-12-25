# Tabler — project rules

Shared instructions for all AI agents (Claude Code, Cursor, Codex, etc.). This file is the single source of the project rules: agents that follow the `AGENTS.md` convention read it directly, and Claude Code loads it through `CLAUDE.md`, which imports it. The rest of the agent configuration lives in `.agents/` (`rules/` + `skills/` + `agents/`); `.claude/{skills,agents}` and `.cursor/{rules,skills,agents}` are symlinks into it, and the root `CLAUDE.md` only `@`-imports this file and `rules/*.mdc` for Claude Code — edit the files under `.agents/` only. Rules in `rules/*.mdc` (`docs`, `v2`) always apply.

## Project structure

- `packages/core/` — `@tabler/core`: SCSS sources (`packages/core/scss/`), JS, the distributable framework.
- `packages/astro/` — `@tabler/astro`: the Astro components (`src/components/`), their helpers (`src/lib/`) and the icons. `preview`, `docs` and `screenshots` import them with the `@ui` alias; other files of the package come from `@tabler/astro/…`. A prototype as a package: private, not published.
- `packages/react/` — `@tabler/react`: React components on top of the classes and plugins of core. A prototype: private, not published.
- `packages/vue/` — `@tabler/vue` and `packages/svelte/` — `@tabler/svelte`: the same components for Vue and Svelte, also private prototypes. Keep the components, prop names and tests of the three packages the same.
- `preview/` — `@tabler/preview`: demo site built with Astro (pages in `preview/pages/*.astro`).
- `docs/` — `@tabler/docs`: documentation site built with Astro (content in `docs/content/**/*.mdx`); docs-specific rules: `.agents/rules/docs.mdc`.
- `shared/` — Astro components of the sites (`components/`, `layouts/`, `lib/`) shared by `preview` and `docs` via `@shared`; JSON data in `data/` via `@data`; plus `static/`.
- `docs/components/` — docs-only Astro components (`Example`, menu, …) via `@components`.
- Package manager: pnpm workspaces + turbo. Node.js >= 22.12.
- `DESIGN.md` — the design tokens (generated from `packages/core/scss/`) and when to use each role. Read it before choosing a color, radius or shadow.
- `packages/astro/src/components/<name>.meta.ts` — when not to use a component, its limits and a call to copy. Read it before using the component. After an edit to a page, run `pnpm run check:design-rules`; never add to its baseline to make an error go away.

## Skills

Task-specific instructions live in `.agents/skills/<name>/SKILL.md` — read the matching one before starting, it is the source of truth for that area.

The names of these skills start with `tabler-`, and the directory name equals the `name` in the front matter. They are for working on this repository and carry `metadata.internal: true`, so `npx skills add tabler/tabler` skips them. The public skills for people who build with Tabler live in `skills/<name>/SKILL.md`; they are generated from `docs/lib/agent-skills/<name>/SKILL.md` by `pnpm run generate:agent-skills` (checked by `pnpm run check:agent-skills`), so edit the source in `docs/lib/`, never the copy in `skills/`.

| Skill | Use it when |
| --- | --- |
| `tabler-ui-component` | creating or extending a component in `packages/astro/src/components/` or `shared/components/` |
| `tabler-astro-scripts` | a component or page needs client-side JavaScript |
| `tabler-page-layouts` | choosing or changing the page chrome (`shared/layouts/`) |
| `tabler-shared-lib` | moving logic into `shared/lib/` and testing it |
| `tabler-core-scss` | writing or changing styles in `packages/core/scss/` |
| `tabler-core-js` | working on the framework JavaScript in `packages/core/js/` |
| `tabler-backward-compat` | renaming, removing or changing anything in `packages/core/` a user can touch — minor releases must not break projects |
| `tabler-bootstrap-component` | writing a new component class in `packages/core/js/src/bootstrap/` (typed config, events, Data API) |
| `tabler-demo-pages` | adding or updating a page in `preview/pages/` |
| `tabler-write-docs` | writing or updating a page in `docs/content/` |
| `tabler-class-reference` | a docs page needs its `classnames` table added or refreshed |
| `tabler-navigation` | menus, page URLs and docs redirects |
| `tabler-astro-dev` | starting a dev server and verifying a change in the browser |
| `tabler-html-diff` | proving a refactor changes no rendered HTML |
| `tabler-build-pipeline` | assets missing, stale or growing; editing `.build/` or the asset manifests |
| `tabler-generate-changeset` | writing a changeset (always — never hand-write the file) |
| `tabler-mr-description` | drafting an MR/PR title and description |
| `design-system` | adding or changing anything visible — a component, variant, token, demo page or docs example; the checklist behind the `design-reviewer` agent |
| `tabler-branch-sync` | merging `main` → `dev` → `next` → `v2-dev` |

## Language

- Write all repository content in English: code, comments, documentation, commit messages, PR titles and descriptions.
- Use simple English in documentation: short sentences, common words, direct instructions.

## HTML and component guidelines

### Astro pages and components

- Pages are Astro components; reusable markup lives in `shared/components/`.
- Building or changing a shared component: follow the `tabler-ui-component` skill (Props interface, prop names, class composition, slots).
- Client-side JavaScript: follow the `tabler-astro-scripts` skill. Always `<script is:inline>` inside `<CaptureScript>` — never a bundled script.
- Page chrome (header, navbar, sidebar, wrappers) comes from a layout in `shared/layouts/` — see the `tabler-page-layouts` skill. Pages never hand-roll it.
- Logic beyond assembling classes belongs in `shared/lib/*.ts` with a sibling `*.test.ts` — see the `tabler-shared-lib` skill.
- Icons: use the shared component — `<Icon name="home" />` (import from `@ui/Icon.astro`).
- Links between preview pages are relative: `./job-listing.html` (root-level pages).
- Boolean HTML attributes in Astro: `selected={true}` renders a bare attribute, but some attributes (e.g. `multiple`) render `="true"` — use `multiple ? '' : undefined` when a bare attribute is required.

### CSS classes

- Use Bootstrap 5 classes plus Tabler's custom classes.
- Follow Tabler's CSS custom properties pattern: `--component-property`.
- Cards: `card` for containers, `card-body` for content, `card-header` / `card-title` for headers.
- Buttons: `btn` for all buttons; `btn-primary` for primary actions; plain `btn` for secondary actions and `btn-ghost` for quiet ones. Never use the secondary colour on a button, anywhere: no `btn-secondary`, `btn-outline-secondary` or `btn-ghost-secondary` (in `Button.astro` that means no `color="secondary"`). `btn-sm` for small buttons; `w-100` for full width.
- `btn-action` is always combined with `btn` (typically `btn btn-action btn-sm` for icon actions in headers and toolbars) — never use `btn-action` on its own.
- Forms: `form-control` for inputs, `form-label` for labels, `form-check` for checkboxes/radios, `form-select` for dropdowns.
- Layout: Bootstrap grid (`row`, `col-*`), `container-xl` for main containers, `page-wrapper` / `page-body` for page structure.
- Badges: plain `badge` class; do not use `badge-outline` or `badge-primary`; do not change badge text color.
- Markdown content: wrap in a `markdown` class container.

### Accessibility

- Use semantic HTML elements and proper heading hierarchy.
- Include ARIA labels (e.g. `aria-label` for icon-only buttons) and alt text for images.

### Verifying changes

- Start dev servers and check pages in the browser with the `tabler-astro-dev` skill (preview 3000, docs 3010); never build while a dev server is running.
- For a change that should not alter rendered HTML, prove it with the `tabler-html-diff` skill.

## SCSS guidelines

- Follow the `tabler-core-scss` skill for anything under `packages/core/scss/`: custom-property pattern, the build-time `--tblr-` prefix, dark mode, RTL, sass-true tests and the lint/size gates.
- Use semantic class names that describe purpose, not appearance.
- Keep Bootstrap-compatible class naming conventions.
- Group related styles together with clear comments; keep consistent spacing and indentation.

## Git conventions

### Branch naming

- Lowercase, kebab-case, format: `<type>/<short-description>` or `<type>/<issue-id>-<short-description>` (issue id as `gh-123`, never `#`).
- Allowed types: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`, `build`, `ci`, `perf`, `style`, `revert`.
- Examples: `feat/gh-123-add-stepper-component`, `fix/markdown-table-overflow`.
- Branch off `dev` for fixes, docs and tooling, and open the PR to `dev`.
- A new feature goes to `next`: a new component, plugin, class, option, `data-*` attribute, Sass variable or page, anything that needs a `minor` changeset. Branch off `origin/next` and open the PR with `--base next`. A feature branch started from `dev` is moved with `git rebase --onto origin/next <merge-base with origin/dev>`.

### Commit messages

- English, conventional commit format when possible: `feat: add progress steps component`, `fix: update icon stroke width for better visibility`.

### Pull requests

- Title in English, capitalized, present tense, ideally <= 72 chars, no trailing period.
- Description in English, skimmable (bullets, short paragraphs), focused on **why** the change is needed and its user-visible effect. Recommended template:

  ```md
  ## Summary
  - <1-3 bullets describing the change and why>

  ## Changes
  - <key implementation notes, non-obvious decisions>
  ```

- Mark WIP PRs as drafts.

### Changesets

- **Always use the `tabler-generate-changeset` skill** (`.agents/skills/tabler-generate-changeset/SKILL.md`) to write a changeset — both when asked for one and on your own before committing or opening a PR that touches `packages/core/`, `preview/`, or `docs/`. Do not hand-write the file.
- Each change gets a separate file in `.changeset/` with a descriptive kebab-case filename (e.g. `progress-sizes.md`).
- One sentence per changeset, **130 characters or fewer** (hard ceiling 160, only when a longer list is the actual content), starting with an action verb (`Added`, `Updated`, `Fixed`, `Removed`), with backticks for code elements (`.btn-ghost`, `stroke-width`, `1.5`, `arrow-up`). A changeset is one changelog line — keep the reasons, implementation notes, and affected-file lists in the PR description. Always name a concrete component, class, variable, page, or dependency; "Fixed mixed declarations in SCSS" tells a reader nothing.
- Version bumps: **major** = breaking changes; **minor** = new features, components, or pages; **patch** = bug fixes, small improvements, style/accessibility tweaks.
- Packages: `"@tabler/core"` for SCSS/JS/classes, `"@tabler/preview"` for demo pages, `"@tabler/docs"` for documentation; list multiple packages when the change spans areas.
- Example:

  ```md
  ---
  "@tabler/core": minor
  "@tabler/preview": minor
  ---

  Added Progress Steps component for step-by-step navigation indicators.
  ```

- If a PR changes SCSS or any package behavior, it must include a changeset.
