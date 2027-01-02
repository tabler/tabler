# Bootstrap v5 → v6: analysis and a phased plan for Tabler 2.0

**Status:** analysis, decisions and task board. Nothing implemented yet beyond the Floating UI branch.

**Source of truth:** local Bootstrap checkout at `~/htdocs/bootstrap`, branch `v6-dev`
(`6.0.0-alpha1`, 495 commits ahead of `main`/5.3.8, work from 2025-08-26 to 2026-07-22).
Primary reference: `site/src/content/docs/guides/migration.mdx` (539 lines).
Upstream also ships `skills/bootstrap-v5-v6-migration`, a phase-by-phase migration skill for
coding agents — worth reading as a ready-made checklist.

Diff size: `scss/` 150 files, +11 585 / −8 889. `js/src/` 36 files, +6 208 / −2 149.

Tabler's exposure: `core/scss/bootstrap/` holds ~5 000 lines of vendored upstream Sass and
`core/js/src/bootstrap/` ~4 900 lines of a vendored TypeScript port of the v5 plugins.

---

## 1. What actually changed upstream

### 1.1 Class naming moved from infix to prefix

Every responsive and state class now uses a Tailwind-style `prefix:class` pattern.

| v5 | v6 |
| --- | --- |
| `.col-md-6` | `.md:col-6` |
| `.d-md-none` | `.md:d-none` |
| `.navbar-expand-md` | `.md:navbar-expand` |
| `.offset-md-2`, `.g-md-3` | `.md:offset-2`, `.md:g-3` |
| `.container-sm` | `.sm:container` |
| `.table-responsive-md` | `.md:table-responsive` |
| `.list-group-horizontal-md` | `.md:list-group-horizontal` |
| `.sticky-md-top` | `.md:sticky-top` |
| `.opacity-50-hover:hover` | `.hover:opacity-50` |
| `.d-print-none` | `.print:d-none` |
| `.dialog-fullscreen-sm-down` | `.sm-down:dialog-fullscreen` |

In Sass, `breakpoint-infix()` became `breakpoint-prefix()` and returns `"md\:"`;
`loop-breakpoints-up` / `loop-breakpoints-down` expose `$prefix` instead of `$infix`.

Breakpoints themselves moved: `lg` 992 → 1024, `xl` 1200 → 1280, `xxl` renamed to `2xl` and
1400 → 1536. Containers: `xl` 1140 → 1200, `2xl` 1320 → 1440. `$grid-breakpoints` → `$breakpoints`.

### 1.2 Sass architecture

- `_variables.scss`, `_variables-dark.scss` and `_maps.scss` are gone. New files: `_config.scss`
  (all variables), `_colors.scss`, `_theme.scss`, and a rewritten `_root.scss`.
- CSS cascade layers declared in `_root.scss` and applied across every partial. Upstream hit the
  same limitation we did: Sass will not allow `@use`/`@forward` inside `@layer`.
- `$prefix` was removed from Sass. Custom properties are authored unprefixed and prefixed at build
  time by `postcss-prefix-custom-properties` — the same approach Tabler already shipped in 1.5
  (`.build/build-css.ts`).
- Node Sass support dropped. RFS removed entirely (`scss/vendor/_rfs.scss` deleted); responsive
  type now uses `clamp()`.
- New directory grouping with `index.scss` per group: `scss/layout/`, `scss/content/`,
  `scss/buttons/`, `scss/forms/`, `scss/mixins/`, `scss/helpers/`.
- All `$*-focus-box-shadow` variables removed in favour of one `focus-ring()` mixin driven by
  `--focus-ring*` custom properties.
- `$enable-dark-mode` removed — dark mode is always compiled, switched at runtime via `data-bs-theme`.

### 1.3 Colour system

- Every colour variable is `oklch()`; tint/shade scales are generated with `color-mix(in lab, …)`
  in the compiled CSS.
- **All `--*-rgb` custom properties and `rgba()` patterns are gone.** This is a hard browser
  requirement on `oklch()` and `color-mix()`.
- A `.theme-*` class sets `--theme-bg`, `--theme-fg`, `--theme-border`, `--theme-contrast` and
  components only read those tokens. Per-colour component classes are replaced by composition:
  - `.btn-primary` → `.btn-solid .theme-primary`
  - `.btn-outline-primary` → `.btn-outline .theme-primary`
  - `.badge.bg-primary` → `.badge-subtle .theme-primary`
  - the same for alerts, tables, cards, accordions and pagination
- New button variants: `.btn-solid`, `.btn-outline`, `.btn-subtle`, `.btn-text`, `.btn-styled`,
  `.btn-icon`, plus a `.btn-xs` size. Buttons and inputs share `--btn-input-*` sizing tokens.

### 1.4 Components rebuilt on native browser APIs

This is the substantive part of the release, not the renames.

- **Modal → Dialog** on the native `<dialog>` element with `showModal()`/`show()`/`close()`.
  The `.modal-dialog` / `.modal-content` wrappers and the `.modal-backdrop` element are gone
  (`::backdrop` instead), and with them the internal `util/backdrop`, `util/focustrap` and
  `util/scrollbar` helpers — the browser supplies the backdrop, the focus trap and the inert top
  layer. Scroll lock is `:root.dialog-open` plus `scrollbar-gutter: stable`.
- **Offcanvas → Drawer**, sharing a `DialogBase` class with Dialog, plus swipe-to-dismiss and a
  `.drawer-sheet` variant.
- **Responsive navbar uses Drawer, not Collapse.** The toggler targets a `<dialog class="drawer">`.
  `.navbar-light` / `.navbar-dark` removed.
- **Accordion on `<details>`/`<summary>`**, no JavaScript for open/close. Exclusive groups use the
  HTML `name` attribute instead of `data-bs-parent`. `.accordion-button` and `.accordion-collapse`
  are gone.
- **Carousel on CSS scroll snap.** No more `float` + `translateX` or a custom swipe handler. New
  multi-slide, peek, gap and centre modes. `ride` → `autoplay` (boolean, opt-in), `wrap` →
  `ends: loop|wrap|stop`. Removed `.carousel-caption`, `.carousel-dark`, `.carousel-control-prev/next`
  and the transitional `.carousel-item-*` classes.
- **Dropdown → Menu.** `.dropdown-menu` → `.menu`, `.dropdown-item` → `.menu-item`,
  `data-bs-toggle="dropdown"` → `"menu"`, events `*.bs.dropdown` → `*.bs.menu`. The `.dropdown`
  wrapper and `.dropdown-toggle` class are gone and markup flattens from `<ul><li><a>` to
  `<div class="menu"><a class="menu-item">`. Direction comes from `data-bs-placement`.
- Icons (close button, navbar toggler, breadcrumb divider, carousel controls, checkbox marks) are
  drawn with `mask-image` tinted by `currentcolor` instead of embedded SVG or filters.
  `.btn-close-white` and `$btn-close-white-filter` removed.
- `.card-group` and `.*:list-group-horizontal` switched from media queries to **container queries** —
  without a query container (e.g. `.contains-inline`) on a parent they stay stacked.

### 1.5 JavaScript

- **ESM only.** No UMD bundles, no `window.bootstrap` global; `<script type="module">` is required.
  Data attribute APIs are unchanged.
- **Popper replaced by Floating UI** (`@floating-ui/dom`, a peer dependency). The `popperConfig`
  option is now `floatingConfig`.
- **Vanilla Calendar Pro** added as a peer dependency for the new Datepicker.
- ScrollSpy rewritten on `IntersectionObserver` with an activation line (`topMargin`, default `12%`);
  the deprecated `offset` and `method` options are gone.
- **Show and hide transitions moved to CSS.** Collapse no longer measures the element or sets an
  inline size: `.show` is the only state, the size animates through `interpolate-size`, and
  `@starting-style` plus a discrete `display` transition cover the way in and out. Toast, tooltip,
  popover, menu and tab panes fade the same way. `.collapsing` and `.showing` are gone upstream.
- New plugins: `Menu`, `Dialog`, `Drawer`, `Combobox`, `Chips`, `OtpInput`, `Strength`, `Range`,
  `Toggler`, `Datepicker`, `NavOverflow`.

### 1.6 Utilities — the quiet breakage

Class names survive but their values change, so old markup compiles and silently looks wrong.

- `$spacers` grew from 0–5 to 0–12 and **remapped** (alpha.2; alpha1 had 0–9): v5 `3` (1rem) is
  v6 `5`; v5 `4` (1.5rem) is v6 `7`; v5 `5` (3rem) is v6 `12`.
- `.rounded-N` regenerated from a numeric `$radii` map (`--radius-0`…`--radius-9`); v5 `.rounded-1`
  is roughly v6 `.rounded-3`, v5 `.rounded-4` is v6 `.rounded-8`.
- `.fs-1`…`.fs-6` replaced by ascending t-shirt sizes `.fs-xs`…`.fs-6xl`; `.lh-base` → `.lh-md`;
  `.display-1`…`.display-6` and `.lead` removed with no single-class replacement.
- `.text-*` colour utilities → `.fg-*`; `.text-bg-*`, `.bg-light`, `.bg-dark` and `.bg-body-*`
  removed in favour of a neutral `.bg-1`…`.bg-4` scale; `.text-reset` → `.fg-reset`.
- `.mh-*` / `.mw-*` → `.max-h-*` / `.max-w-*`; new `.min-h-*` / `.min-w-*`.
- Negative margins reduced to `.ms--1`, `.ms--2`, `.me--1`, `.me--2`.
- Spacing and border utilities now emit **logical properties** (`margin-block-start`,
  `padding-inline-start`, `border-inline-end`) with unchanged class names.
- Layered, themeable shadows: `.shadow-xs`…`.shadow-xl`, `.shadow-{color}`, `.shadow-opacity-*`.
- `link-*` utilities folded into `underline-*`.
- New `.contains-inline` / `.contains-size` container-query utilities, `.grid-cols-*`,
  `.place-items`, `.justify-items`, `.border-keyline` (0.5px).
- New `.space-x-*` / `.space-y-*` (margin on the children) and `.divide-x` / `.divide-y` (border
  between the children), built on a `child-selector` option of the utilities API. Tabler 1.x had
  classes with the same names and another meaning.

### 1.7 Forms

- **`.form-select` removed** — use `.form-control` on `<select>`.
- `_form-check.scss` split into `_checkbox`/`_radio`/`_switch`; `.check` goes directly on the
  `<input>` with no wrapper. `.btn-check` moves to the `<label>` with a nested input, using `:has()`
  instead of `id`/`for` pairs.
- Validation rewritten: no `.was-validated`, no bare `:valid`/`:invalid`. Opt in with
  `data-bs-validate` on the `<form>` and style `:user-invalid`. `$enable-validation-icons` and all
  background validation icons removed. `$form-validation-states` → `$validation-states`.
- `.form-range` becomes a wrapper; the input takes `.form-range-input` and the component is
  JavaScript-driven.
- New `.form-field` / `.form-group` grid layout primitive (label + control + help + feedback).
  Input groups lose `flex-wrap` and `.has-validation`.

### 1.8 Bootstrap moved onto Tabler's turf

v6 adds components Tabler already ships under the same names: **avatar** (`core/scss/ui/_avatars.scss`),
**chip** (`_chips.scss`), **stepper** (Tabler's `_steps.scss`), **prose** (`_markdown.scss`, with
the `.not-prose` opt-out), plus progress and status work.
It also adds ones Tabler does not have: **otp-input**, **datepicker**, **combobox**,
**form-adorn**, **password strength**, **nav-overflow**, **form-field**.

The class names collide while the APIs and tokens do not. Before 2.0 we have to decide, per
component, whose definition of `.avatar`, `.chip` and `.stepper` wins.

---

## 2. Fit with the agreed 2.0 direction

**Changed on 2026-12-30 (decision 24): Tabler 2.0 is a superset of Bootstrap 6.** Markup and
JavaScript written for Bootstrap 6 work on Tabler without changes; the names kept from 1.x and
Tabler's own names live next to the v6 ones, and the values of the scales stay Tabler's. The
paragraphs below are the direction before that date, kept for the reasoning; where they say a v6
name is skipped, decisions 24–32 now say it is added.

The decision on record for 2.0 was: our own core, **v5 class names with v6 architecture**, no
wholesale port of v6. Against that, the upstream diff splits fairly cleanly.

**Take:**
`_config` / `_colors` / `_theme` / `_root` split with the `defaults()` + `tokens()` pattern ·
cascade layers · PostCSS prefixing (already shipped in 1.5) · one `focus-ring()` mixin ·
logical properties · native `<dialog>` and `<details>` (removes JavaScript and fixes several
findings from our a11y audit) · Floating UI (already in progress on
`migrate-popper-to-floating-ui`) · the `$radii` scale · scroll-snap carousel ·
the `md:` prefix syntax (decided 2026-09-10, phase 8).

**Skip:**
the **values** of the `$spacers` and `.rounded-*` remapping (decision 4). `.fg-*` is no longer
skipped: it replaces the `.text-*` colour classes (decision 25).

**Cannot be taken halfway:**
`oklch()` + `color-mix()` and the death of `--*-rgb` — they are the foundation of the `.theme-*`
system and every colour variant, so adopting the v6 token architecture means adopting the browser
requirement too. Same for ESM-only JavaScript.

---

## 3. Phased migration plan

Phases are ordered by dependency. **All 2.0 work targets the long-lived `v2-dev` branch** (already on
origin); each phase lands as its own feature branch cut from `v2-dev` and merged back by PR, never
into `dev`, which is frozen for 1.x. Every phase that
claims to be output-neutral must be proved with the `html-diff` harness; every phase that changes
class emission must go through `check-markup-classes`.

### Phase 0 — Decisions and prerequisites

No code. Settle the things that later phases cannot proceed without.

- Browser baseline: `oklch()` and `color-mix()` are in, and the floors are the ones of Bootstrap 6
  (section 5, decision 1). Phases 2 and 3 can start.
- Distribution: ESM only, the UMD `tabler.js` bundle is dropped. Phase 5 can start.
- Class-name policy: confirm v5 names stay, and write down the exceptions we are willing to make.
- Component namespace policy for `.avatar` / `.chip` / `.stepper`: unify with upstream (see phase 9).
- Read `~/htdocs/bootstrap/skills/bootstrap-v5-v6-migration/SKILL.md` and lift anything reusable
  into our own migration notes.

**Deliverable:** a short decision record; 2.0 upgrade guide skeleton in `UPGRADE.md`; this document
committed on `v2-dev` (it currently sits there untracked).

### Phase 1 — Sass module architecture

Restructure without changing a single byte of compiled CSS.

- Split `core/scss/_variables.scss`, `_variables-dark.scss` and `_maps.scss` into `_config.scss`,
  `_colors.scss`, `_theme.scss`, reworking `_props.scss` / `_root` accordingly.
- Add `index.scss` per directory (`ui/`, `forms/`, `mixins/`, `helpers/`, `layout/`) and route
  `tabler.scss` through them.
- Introduce the `defaults()` + `tokens()` pattern so compile-time and runtime overrides are one
  mechanism.
- Keep `@layer` out of this phase — it lands in phase 3b, after the byte-diff-gated phases.

**Files:** `core/scss/_variables.scss`, `_variables-dark.scss`, `_maps.scss`, `_config.scss`,
`_props.scss`, `_settings.scss`, `_core.scss`, `tabler.scss`.
**Done in #4094:** `_settings.scss`, `_variables-dark.scss` and `_maps.scss` are removed. `_config.scss`
holds the configuration (flags, spacing, type, grid, breakpoints), `_colors.scss` the palette and
`_theme.scss` the theme colors, dark values and utility maps. The hub that every partial loads is
`_tokens.scss` (`@use '../tokens' as *`), because `_config.scss` now holds values, as in v6. A
variable that one component reads sits at the top of that component's partial; `_variables.scss`
keeps the values that several components read, and the `!default` variables of partials that
`tabler.scss` does not forward (flags, payments, social, vendor, marketing).
**Gate:** `html-diff` must show zero diff; byte-diff of `core/dist/css/tabler.css`.
**Risk:** low mechanically, high in volume. This is the phase where `@use … as *` writing back to
config bites, per the existing SCSS module notes.

### Phase 2 — Colour system on oklch and theme tokens

The point of no return for browser support, and we take it. The 2.0 browser baseline is the one of
Bootstrap 6 (decided 2026-12-29): Chrome and Edge 138, Safari and iOS 26. Firefox is at 151, above
Bootstrap's 147, for style queries (decided 2026-12-30). It is in
`.browserslistrc` and in the upgrade guide.

- Convert colour variables to `oklch()`; generate tint/shade with `color-mix(in lab, …)`.
- Introduce `--theme-bg` / `--theme-fg` / `--theme-border` / `--theme-contrast` and a `.theme-*`
  class family.
- ~~Remove `--tblr-*-rgb` and every `rgba(var(--tblr-*-rgb), …)` call site.~~ Done (#4216).
- Decide whether Tabler's colour variants keep emitting `.btn-primary` etc. as thin compositions
  over `.theme-primary`, so v5 markup keeps working.

**Files:** `core/scss/_colors.scss` (new), `_theme.scss` (new), `_props.scss`, all of
`core/scss/ui/**` that uses `-rgb`.
**Gate:** contrast gate from the a11y work; visual review of dark mode; `html-diff` will legitimately
differ here, so review it by hand.
**Risk:** high. The earlier standalone `light-dark()` / `color-mix()` attempt (issue #2720, branch
`dev-scss-light-dark`) is abandoned; this phase supersedes it, so reuse its lessons (cascade order
of `color-scheme`, the token-dump verification harness) but not its code.

### Phase 3 — Token scales

- Adopt the numeric `$radii` map and `--radius-0`…`--radius-9`, keeping `.rounded-*` mapped to the
  v5 values so existing markup does not shift.
- `$spacers` keeps Tabler's values (decision 4): adopting the v6 scale would silently change every
  `.p-3` / `.m-4` in every Tabler template. The keys that only v6 has (`7`…`12`) are added with
  values that continue Tabler's scale; the same for `.rounded-6`…`.rounded-9`.
- Replace all `$*-focus-box-shadow` with one `focus-ring()` mixin over `--focus-ring*` tokens.
  Step 1 done (#2972): `focus-ring()` reads `$focus-ring-box-shadow` and every focus consumer calls
  it; the `$*-focus-box-shadow` variables stay as `!default` aliases; CSS byte-identical. Tabler
  keeps the two-layer `box-shadow` look, not v6's `outline`, and the `forced-colors` fallback in
  `layout/_accessibility.scss` stays. `.form-select` is still a single-layer exception. Step 2
  (emit `--focus-ring-box-shadow` on `:root`, fix the `.focus-ring` helper, decide the
  `.form-select` ring) is a follow-up.
- Consider the layered shadow scale (`.shadow-xs`…`.shadow-xl`) and `.border-keyline`.
- Skip the `.fs-*` renaming — it inverts the scale direction and breaks every page.

**Files:** `core/scss/_config.scss`, `_props.scss`, `core/scss/mixins/**`, `core/scss/_utilities.scss`.
**Gate:** `html-diff` zero diff for the radius and focus-ring work.

### Phase 3b — Cascade layers

One PR, decided 2026-09-08 (section 5, item 9). Placed after phase 3 because it is the first phase
whose CSS output changes by design, so it must not sit under the byte-diff-gated phases.

- Declare the layer order once, with Bootstrap v6's flat names, in `core/scss/_layers.scss`,
  forwarded by every entry that emits layered rules:
  `colors, config, root, reboot, layout, content, forms, components, custom, helpers, utilities`.
  No `tabler.*` nesting; the Tailwind v4 name overlap is accepted, as upstream accepts it.
- Wrap per partial with `@layer x { … }` (Sass forbids `@use`/`@forward` inside a block; the
  `meta.load-css` variant from PR #2396 is not used). The module graph from PR #2689 stays as is.
- Mapping: the `:root` token partials (`bootstrap/root`, `props`, `layout/root`, `tabler-themes`)
  and `layout/dark` stay unlayered, exactly as upstream (v6 declares `colors, config, root` but never
  wraps its `:root` rules; a layered `color-scheme: dark` switch would lose to the unlayered light
  default); `reboot`; `layout` = containers, grid; `content` = type, images, tables, `ui/typo`;
  `forms` = `bootstrap/forms` + `ui/forms`; `components` = buttons, every other `bootstrap/*` and
  `ui/*`, `layout/page`, `layout/core`, `layout/navbar` (page and core hold `.page-title` and
  friends, which lose to `h1` in `content` from the `layout` layer); `custom` = empty, documented
  slot for user overrides; `helpers`; `utilities` = `utilities/api` + `utils/*`.
- Hoist `bootstrap/forms/_input-group.scss` and `_validation.scss` into `components` — they
  cross-style `.btn` and z-index, and break grouped-button radii from the `forms` layer (the July
  prototype hit this; upstream does the same). The form components built from buttons, tags and
  dropdown menus (`ui/forms/_form-number-input`, `_combobox`, `_phone-input`) sit in `components`
  for the same reason.
- A token switched on `<html>` (`html[data-bs-sidebar^='folded']` and `--sidebar-width`) stays
  unlayered next to its `:root` default: a layered rule cannot beat an unlayered one on the same
  element.
- Unlayered on purpose: `@property`, `@font-face`, `@keyframes`, and `tabler-vendors.scss` —
  third-party CSS is unlayered and the preview loads it before `tabler.css`, so a layered override
  would lose to it. The exceptions are Tabler's own parts that no library styles: the nouislider
  thumb colour and the map markers are layered, otherwise the `.text-*` and `.px-*` utilities used
  on them lose.
- Drop `!important` from utilities and remove `$enable-important-utilities`, as upstream did (v6 dist
  carries 150 `!important`, Tabler 1.5 carries 2647). Layer order now guarantees utilities beat
  components; unlayered project CSS beats utilities, which is the documented model.
- Review `_extends.scss`: Sass places an extending selector in the layer of the rule it extends
  (`.h1 { @extend h1 }` lands in `content`), so cross-layer extends move selectors silently.
  Outcome: `.h1`–`.h6` and `.hr` land in `reboot` and `content` next to their element targets,
  as intended; the file's own declarations (`.prose > table`) go into a nested `@layer content`.
- Never nest a named layer inside another layer block: it becomes a sub-layer (`components.helpers`).
  `scss/tests/cascade-layers.test.mjs` checks this, the layer order in every bundle and after
  minification, and that only tokens and colour mode switches stay unlayered.
- Docs: a "Cascade layers" section in the customisation guide and an upgrade-guide entry — unlayered
  project CSS now wins on every property, and project `!important` no longer beats Tabler's.

**Files:** `core/scss/_layers.scss` (order), every partial under `core/scss/bootstrap/**`, `ui/**`,
`layout/**`, `marketing/**`, `helpers/**`, `utils/**`, `mixins/bootstrap/_utilities.scss`,
`_variables.scss`, `_deprecated.scss`, `_extends.scss`, the bundle entries. The build needs no
change: cssnano keeps the order statement first in the minified files.
**Gate:** by-design CSS diff, so no byte-diff; instead zero `html-diff`, the screenshots package over
every preview page, a `getComputedStyle` per-page comparison before/after, and a control test that a
utility beats a component without `!important`.
**Risk:** medium. The specificity model changes for every user; the `!important` inversion inside
layers is the part that bites, so the review has to list every remaining `!important` and its layer.

### Phase 4 — Logical properties

Already scoped on the `migrate-css-physical-directions-to-logical` branch. Upstream did the same,
which validates the direction.

- Emit `margin-block-*` / `padding-inline-*` / `border-inline-*` from spacing and border utilities
  with unchanged class names.
- Reconcile with the `--tblr-dir` multiplier work for `translateX`.

**Gate:** RTL build comparison; `html-diff` zero diff.

**Status:** #2974 landed the block axis of the spacing and border utilities (`mt` / `mb` / `my`,
`pt` / `pb` / `py`, `.border-top` / `.border-bottom` / `.border-y`, negative `mt` / `mb` / `my`) plus
the non-geometry physical leftovers (`_extends.scss` markdown-table padding, `_spinners.scss` border).
The inline axis was already logical. `tabler.css` changed by property rename only; `tabler.rtl.css`
changed by the same renames plus the three inline-axis sweep lines, which rtlcss no longer flips
because the logical property now resolves the direction itself — rendered output is unchanged.

**rtlcss is gone.** The `*.rtl.css` build and the `rtlcss` dependency were removed: one stylesheet
serves both directions, matching Bootstrap v6. Box-model sides use logical properties. A value with
no logical form (`transform`, `background-position`, `transform-origin`, a `box-shadow` offset) is
multiplied by `--tblr-dir` through the `dir-flip()`, `dir-start()` and `dir-end()` helpers. The
RTL-only rule in `bootstrap/_reboot.scss` is a `:dir(rtl)` rule.

Popover and tooltip arrows keep physical values on purpose: they are placed by physical side.
Decorative rotations and gradients are not mirrored.

### Phase 5 — JavaScript runtime

- ESM only. Drop the UMD build from `core/package.json` (`js:build:standalone`, `js:min:*`); no
  compatibility bundle. `<script type="module">` becomes
  the documented way to load `tabler.js`, and the `window.tabler` global goes with the bundle.
- Finish the Floating UI migration (#2966). The option is `positionConfig`; v6's `floatingConfig`
  works next to it and wins when both are set. `popperConfig` stays as a deprecated alias for one
  major.
- The JavaScript API of v6 works next to Tabler's own names. Done: `container`, `strategy`, `menu`
  and `floatingConfig` of the menu, `data-bs-hash` for collapse and tab, and the v6 options and
  methods of the combobox, the OTP input, the strength meter and the datepicker. Left out: the chip
  selection of the v6 combobox (`selectChip()`, `clearSelection()`, `getSelectedValues()`,
  `removeSelected()` and its `select` event), because Tabler's tags sit inside the toggle button.
- Take the ScrollSpy rewrite (`IntersectionObserver` + activation line) into
  `core/js/src/bootstrap/scrollspy.ts`.
- Prepare to delete `util/backdrop.ts`, `util/focustrap.ts`, `util/scrollbar.ts` — but only after
  phase 6 lands, since they are what the native `<dialog>` replaces.
- Show and hide transitions from CSS. Done for Collapse and Toast: the JavaScript only toggles
  classes and waits for the transition. Different from upstream on purpose: `.collapsing` stays on
  the element for the time of the transition and carries the animation and `overflow: clip`, because
  a permanent clip on `.collapse` would cut the dropdowns of `.navbar-collapse`; the animation sits
  in `@supports (interpolate-size: allow-keywords)`, so other browsers open and close at once;
  `.showing` and `.hide` are still set on a toast. Left for later: tooltip, popover, dropdown, tab
  panes and alert still fade through `.fade` + `.show` with a reflow in JavaScript; modal and
  offcanvas belong to the `DialogBase` task.

**Files:** `core/js/src/bootstrap/**` (~4 900 lines), `core/js/src/tabler.ts`, `core/package.json`,
`core/.build/vite.config.mts`.
**Gate:** `core` vitest suites; browser smoke test of every preview page that initialises a plugin.

### Phase 6 — Native components

The phase with the best effort-to-value ratio: less code, better accessibility.

- Rebuild the modal on `<dialog>`, then rename it to Dialog (decision 22). Watch for Tabler's own
  variants and the `preview/` dialog architecture.
- Rebuild offcanvas on the same `DialogBase`, then rename it to Drawer (decision 23).
- Done: the accordion on `<details>` and `<summary class="accordion-header">`, without
  `.accordion-button`.
- Rebuild the carousel on CSS scroll snap.
- Done: the drawer navbar, as an option next to Collapse. The menu sits in a
  `<dialog class="drawer">` inside the navbar and the toggler uses `data-bs-toggle="drawer"`;
  from the `navbar-expand-*` breakpoint up the panel is `display: contents` and `.drawer-body`
  stands in for `.navbar-collapse`. The sidebar needs no such panel: it is a drawer of its own
  (decision 21). Upstream removed the Collapse path; Tabler keeps it as the default.
- Convert close button, navbar toggler and breadcrumb divider icons to `mask-image` + `currentcolor`.

**Files:** `core/scss/bootstrap/_dialog.scss`, `_drawer.scss`, `_carousel.scss`,
`core/scss/ui/_dialogs.scss`, `_drawer.scss`, `_carousel.scss`, `_accordion.scss`, `_close.scss`,
`core/js/src/bootstrap/{dialog,drawer,carousel,collapse}.ts`, plus `shared/ui/**` and
`preview/pages/**` markup.
**Gate:** `html-diff` will differ by design — review page by page; keyboard and screen-reader passes.
**Risk:** high, but each component can ship independently.

### Phase 7 — Forms

- `.form-select` stays as it is in 2.0; nothing in markup, docs or SCSS changes for it. Revisit
  after 2.0.
- ~~Split `_form-check.scss` into checkbox / radio / switch, with `.check` directly on the input.~~
  Done: `_check.scss`, `_radio.scss`, `_switch.scss` with their own token maps; `.check`, `.radio`
  and `.switch` (with `-sm` / `-lg`) share one set of rules with `.form-check-input` and
  `.form-switch`, which stay. `_form-check.scss` keeps the 1.x layout wrapper. `.btn-check` on the
  `<label>` is not adopted yet.
- Move validation to `data-bs-validate` + `:user-invalid`; drop the built-in validation icons.
- `.form-range` as a wrapper with a JavaScript-driven filled track: done, added beside the v5
  markup. A `.form-range` that is not an input is the v6 wrapper around `.form-range-input`, and the
  `Range` plugin draws the fill, the value bubble and the ticks. An `<input class="form-range">`
  renders as in 1.x and gets no plugin. Tabler's own `range-slider` stays for two handles.
- ~~Evaluate `.form-field` as a layout primitive against Tabler's existing form markup.~~ Done:
  `.form-field`, `.form-field-content`, `.form-field-card` and `.form-group` ship as opt-in classes.
  The field keeps the margins of `.form-label` and `.form-text` instead of a grid gap, so it looks
  like the `.mb-3` + `.form-label` markup, which is not converted.

**Files:** `core/scss/bootstrap/forms/**`, `core/scss/ui/forms/**`, `shared/ui/` form components,
`docs/content/**` form pages.
**Risk:** medium-high, and the most visible to template users.

### Phase 8 — Utilities and the responsive prefix

Kept late because it is the most disruptive phase and the only one that breaks templates on purpose.

- Container-query utilities (`.contains-inline`, `.contains-size`) and grid utilities
  (`.grid-cols-*`, `.place-items`, `.justify-items`) are pure additions — take them (#2975).
- `.card-group` and `.{breakpoint}:list-group-horizontal` on container queries: done. Inside a query container
  (`.contains-inline`, `.contains-size`) they follow the container, as upstream. Outside of one they
  keep the 1.x viewport behaviour through a media-query fallback behind
  `$enable-container-query-fallback` — see open question 16.
- **The `md:` prefix syntax is adopted in 2.0** (decided 2026-09-10). This reverses the earlier note
  in this plan, which deferred it to 3.0 at the earliest. `breakpoint-infix()` becomes
  `breakpoint-prefix()` and returns `"md\:"`; responsive classes move from `.col-md-6` / `.d-md-none`
  to `.md\:col-6` / `.md\:d-none`.
- Measured scope: **2 480 responsive classes across all bundles** (1 670 in `tabler.css`, 810 more in
  `tabler-marketing.css`, which carries its own utilities map), **959 occurrences across 163 tracked
  files**: `preview/` 545 in 69, `shared/` 186 in 41 (including class names inside `shared/data/*.json`),
  `docs/` 154 in 32, and the rest across `core/js/tests/`, `screenshots/` and `.agents/`. An earlier
  pass in this plan said 4 866 in 353 files; that counted generated `.cache` and `.astro` output as
  well, and the tracked total is about five times smaller.
- **Brought back on 2026-12-28.** The rename was lost from `v2-dev` in a history rewrite and
  re-applied on the current branch. The counts in this section are from the first pass in
  September; the map now holds 2 620 pairs (13 print, 27 hover, the rest responsive), 111 of them
  for classes added since, and `.hover-shadow-*` moved to `.hover:shadow-*` as well.
- **Sass side done** (`breakpoint-prefix()`, all call sites, the compatibility plugin). `breakpoint-infix()`
  survives as a deprecated alias so custom Sass written against 1.x still compiles.
- **Print and state variants moved to prefixes too** (question 18, settled 2026-09-10):
  `.d-print-none` → `.print:d-none` (11 classes), `.link-opacity-50-hover` →
  `.hover:link-opacity-50` (14). `generate-utility()` takes one `$prefix` again; the middle position
  is gone entirely.
- **`dark:` is gone upstream.** alpha1 emitted `dark:` utilities inside
  `@media (prefers-color-scheme: dark)`, which our attribute-driven colour mode could not follow, so
  they were not adopted. The built CSS of alpha.2 has no `dark:` class at all, so there is nothing to
  be compatible with.
- The prefix sits at the **front of the whole class**, not in the middle, so the 19
  `breakpoint-infix()` call sites in 13 files cannot be sed'ed: `.col#{$infix}-6` becomes
  `.#{$prefix}col-6`. The four nested `&#{$infix}` blocks (`ui/_tables.scss`, `layout/_navbar.scss`
  ×2, `bootstrap/_navbar.scss`) have to be unrolled into full selectors, because `&` cannot prepend.
  This is the bulk of the SCSS work.
- **Markup swept** by `.build/codemod-class-prefix.ts`: 923 names in 157 files. The codemod is
  committed rather than thrown away, because anyone upgrading their own templates needs it — point it
  at a directory and it edits in place. It matches whole words against the frozen list rather than a
  regex, since parsing alone reads `btn-sm` as `sm:btn`, and it skips the handful of files where a
  1.x name is the subject rather than markup (this plan, the compatibility layer and its test, the
  changesets, the two agent files stating naming policy — those were updated by hand).
- `.container-xl` becomes `.xl:container`, with no exception carved out for it (asked and settled
  2026-09-10). Upstream does the same — v6 ships `.sm:container` … `.\32 xl:container` and lists
  `.container-sm` → `.sm:container` in its own migration guide — and the semantics match the utility
  rule: fluid below the breakpoint, constrained from it up, exactly as `md:d-none` applies from `md`
  up. `.container` and `.sm:container` stay identical, as `.container` and `.container-sm` were.
  `.container-fluid` is unchanged, having no breakpoint.
- `css-escape-ident()` from upstream is only needed if the breakpoints are renamed (question 10). It
  exists to escape the leading digit of `2xl` (`.\32 xl\:`); with `xxl` kept, `xxl\:` needs no escape.
- Hand-written `classnames` front matter (at least `page-layouts`, `navbars`, `modal`, `table`,
  `offcanvas`, `list-group`, `dropdown`, `datagrid`, `carousel`) and the grid and utility prose do not
  follow a codemod — that is separate work, and it is why phase 10 grows with this phase.
- Upstream `.stylelintrc.json` gained a `selector-class-pattern` that allows the prefix; ours sets
  that rule to `null`, so nothing breaks, but turning it on in the v6 form buys a syntax gate.
- v6 also renamed breakpoint values (question 10) and moved `.navbar-expand` and `.table-responsive`
  to container queries. Both are independent of the naming and stay their own decisions.

**Gate:** `check-markup-classes` is the gate that makes any of this reviewable — and it could not
read escaped selectors at all: its css reader stopped at the backslash, so every prefixed class
would have been reported as undefined. Fixed ahead of the phase (#3028). It is not urgent while the
compatibility layer is on — the gate reads the 1.x alias and our markup still uses it — but it blocks
the codemod, since prefixed markup needs a parser that can read the prefixed selector.

`html-diff` cannot prove this phase neutral, because the output changes by design. The proof used
instead compares, for every class in every bundle, its `@media` context, selector shape and
declarations before and after: 11 617 1.x classes preserved, none lost, none changed, and exactly
the 2 480 expected prefixed classes added. That comparison is what caught the three real defects in
the first pass — print utilities emitting `.-printd-inline`, five size modifiers wrongly on the
frozen list, and 810 marketing-bundle classes missing from it.

### Phase 9 — Component namespace collisions

`.avatar`, `.chip`, `.stepper` (Tabler's `.steps`), `.progress` and `.status` are unified with
upstream. Tabler's definition is reworked so that the class names,
modifiers and tokens are compatible with Bootstrap v6's component of the same name; Tabler-only
extras stay as additive modifiers on top. Where Tabler's current name differs (`.steps` vs
`.stepper`) the v6 name is adopted and the old class stays as an alias for one major, listed in the
upgrade guide. This is the one deliberate exception to "v5 names stay", because these components
have no v5 name to keep. Still to decide, per component, is whether to
implement v6's genuinely new components ourselves: **otp-input**, **combobox**, **datepicker**,
**password strength**, **form-adorn**, **nav-overflow**, **form-field**.

Note that our datepicker plans and upstream's choice of Vanilla Calendar Pro may or may not agree —
worth checking before committing to a library.

**Deliverable:** a per-component table (Tabler class, v6 class, what changes, what is aliased) in
the 2.0 planning notes, produced with the `bootstrap-v6-reference` agent before any SCSS moves.

### Phase 10 — Documentation and gates

- Write the 2.0 upgrade guide the way 1.5's was written, with before/after for each breaking change.
- Update `classnames` front matter across `docs/content/**` for every class that moved.
- Extend `check-markup-classes` baselines.
- Add changesets per phase.

---

## 4. Suggested ordering

```
Phase 0  decisions
   ↓
Phase 1  Sass architecture ──────────────┐
   ↓                                     │
Phase 2  oklch + theme tokens            │ (Phase 5 JS can run in parallel
   ↓                                     │  from the start, except for the
Phase 3  token scales                    │  util/* deletions, which wait
   ↓                                     │  on Phase 6)
Phase 3b cascade @layer                  │
   ↓                                     │
Phase 4  logical properties ─────────────┘
   ↓
Phase 6  native components (per component, independently shippable)
   ↓
Phase 7  forms
   ↓
Phase 8  utilities + responsive prefix
   ↓
Phase 9  component ownership
   ↓
Phase 10 docs and gates
```

## 5. Decisions and open questions

Decided:

1. Browser baseline: 2.0 requires `oklch()` and `color-mix()`. The floors are the ones of
   Bootstrap 6's `.browserslistrc` (decided 2026-12-29; branch `main`, 6.0.0-alpha.2): Chrome and
   Edge 138, Safari and iOS 26. Opera 122 and Samsung Internet 30 are Tabler's own
   lines, the first releases on Chromium 138 or later. Firefox is at 151, not Bootstrap's 147
   (decided 2026-12-30): `.{bp}:navbar-expand` is written once with
   `@container style(--navbar-expanded: 1)`, and Firefox has style queries from 151.
2. ESM only. The UMD bundle is dropped in 2.0.
3. `.form-select` is untouched in 2.0.
4. `$spacers`, `.rounded-N` and the other scales keep Tabler's values (decided 2026-12-30).
   Compatibility covers names, structure and behaviour, not the values of a scale: markup written for
   v6 works, with Tabler's rhythm. Keys that only v6 has (`7`…`12`, `.rounded-6`…`.rounded-9`) are
   added with values that fit Tabler's scale.
5. `.avatar` / `.chip` / `.stepper` / `.progress` / `.status` are unified with Bootstrap v6's
   components; old names aliased for one major (phase 9).
7. The option that replaces `popperConfig` is `positionConfig` (#2966); `popperConfig` is kept as a
   deprecated alias. v6's `floatingConfig` is accepted as well and wins over `positionConfig`.
8. A 1.x class that a native component no longer needs is decided per component (decided
   2026-12-30). The accordion is rebuilt on `<details>` with the v6 names, and `.accordion-button`
   and `.accordion-collapse` are removed with no alias, as with Dialog and Drawer. Where the 1.x
   markup can live next to the v6 one, it stays: `.carousel-caption`, `.carousel-control-*`,
   `.btn-close-white`.
9. Cascade `@layer` lands as phase 3b, one PR after the token scales: flat Bootstrap v6 layer
   names (no `tabler.*` nesting), `:root` tokens unlayered as upstream really does, utilities without
   `!important` and `$enable-important-utilities` removed (decided 2026-09-08).
10. Breakpoint and container widths keep Tabler's values (decided 2026-12-30, with decision 4).
    The name of the largest one is decision 26.
11. Forms validation: `data-bs-validate` with `:user-invalid` works, and `.was-validated` works next
    to it (decided 2026-12-30). The same for `.btn-check` on the `<label>` next to `.btn-check` on
    the input, and for `<select class="form-control">` next to `.form-select`, which stays
    (decision 3). On 2026-12-30 `select.form-control` had no select styling at all.
12. The datepicker is on Vanilla Calendar Pro, the library upstream picked; it was already in
    `core/js/src/datepicker.ts`. What is left is the API (decision 28).
13. `data-bs-*` is never dropped: it is part of the compatibility surface (decided 2026-12-30).
    `data-tblr-*` stays as the alias that wins when an element has both.
14. `.badge-outline` is removed in 2.0, not aliased (#3011, decided 2026-09-08). It duplicated the
    soft badge variant (`.bg-{color}-lt` in 1.x) without a role of its own, and `AGENTS.md`
    already forbade it. This is a deliberate exception to "every 1.x class stays": upgrade-guide
    line, no replacement class — markup moves to the soft badge, `.badge.theme-{color}.theme-subtle`
    since decision 35.
15. The `md:` responsive prefix is adopted in 2.0 (decided 2026-09-10, phase 8). This overrides the
    earlier entry in this plan that deferred it to 3.0. It is a deliberate exception to "v5 class
    names stay": every responsive class in every template changes, so it ships with a codemod and an
    upgrade-guide entry. Question 18 settled the print and state prefixes.
16. The 1.x spelling survives, added back over the built css by a PostCSS plugin
    (`.build/postcss-legacy-classes.ts`, decided 2026-09-10): `.md\:d-block { … }` ships as
    `.md\:d-block, .d-md-block { … }`. One authored spelling in Sass, one extra selector per rule
    rather than a duplicated rule, both names at identical specificity and cascade position, and the
    whole layer goes away by deleting the plugin and its frozen class list one major after 2.0. Cost
    measured on `tabler.css`: +98 KB raw, +9 KB gzip (+11%). The alias list cannot be derived by
    parsing — `btn-sm` reads as `sm:btn` — so it is a frozen list of the 2 480 classes 1.x released.
17. The prefix is a **pure rename, with no change in behaviour** (decided 2026-09-10):
    `md:navbar-expand` expands from `md` up, exactly as `.navbar-expand-md` does today, even though
    it now reads like the opposite of `md:table-mobile`. Making the two read alike would change what
    existing markup does, so it is a documentation problem, not a behavioural one. Revisit only with
    the container-query rework of `.navbar-expand` and `.table-responsive`.
18. `print:` and the state prefixes are taken as well (decided 2026-09-10); `dark:` is not. The
    `dark:` of alpha1 lived in `@media (prefers-color-scheme: dark)` and our colour mode is
    attribute-driven, so it would have ignored the theme toggle. alpha.2 ships no `dark:` class, so
    this is not a deviation from the reference version.
19. Modal on native `<dialog>` (phase 6, decided 2026-09-11): the `.modal-backdrop` DOM element is
    dropped, not aliased. Its styling (the `--backdrop-*` custom properties, now
    `--modal-backdrop-*`) moves to the native `::backdrop` of `.modal`, matching upstream's own
    removal of `util/backdrop.js`. The `focus` option is dropped: `showModal()` always moves focus
    in. `data-bs-backdrop="false"` still turns off click-to-dismiss, but the backdrop stays and the
    page behind it is inert. `.modal-open` and the scroll lock stay on `<body>`, through the
    `ScrollBarHelper` the offcanvas uses too: `scrollbar-gutter: stable` would shift the page when
    an offcanvas opens. Revisit it with the offcanvas rebuild.
    Overlays appended to `<body>` are under the top layer while a modal is open, so inside a modal
    they must stay in its subtree. Tooltips, popovers, the color picker, the datepicker and the
    shared `Select` do that on their own.
20. `.theme-dark` no longer turns on dark mode and has no alias (phase 2, decided 2026-12-29). The
    `.theme-*` names are the color roles of v6, so an alias would keep the clash. This is a
    deliberate exception to "every 1.x class stays": markup moves to `data-bs-theme="dark"`. No
    `.theme-dark` color class is added either, and `entry-points.test.mjs` guards it.
21. `.navbar-vertical` is removed in 2.0, not aliased (#4093, phase 6). The sidebar is its own
    component, `<dialog class="sidebar">`, and a drawer opened by the Drawer plugin below its
    breakpoint; the folded rail works only above it. This is a deliberate exception to "every 1.x
    class stays": the markup changes too, so it ships with an upgrade-guide entry instead of an
    alias. The horizontal navbar uses Collapse by default, so question 6 stays open for it.
22. Modal takes the Bootstrap 6 name: Dialog (decided 2026-12-30). Classes, custom properties,
    markup structure, `data-bs-toggle` / `data-bs-dismiss` values, events and the export follow
    upstream, and the v5 names are removed with no alias. Tabler keeps its design and its default
    values. This replaces the names in decision 19. The differences from upstream are: `xxl`
    instead of `2xl` in the prefixes, the `stacked` option, a dialog taller than the window scrolls
    instead of running off-screen, and Tabler's own classes (`.dialog-status`, `.dialog-blur`,
    `.dialog-full-width`, `.dialog-top`).
23. Offcanvas takes the Bootstrap 6 name: Drawer (decided 2026-12-30). Classes, custom properties,
    `data-bs-toggle` / `data-bs-dismiss` values, events and the export follow upstream, and the v5
    names are removed with no alias. The state is the `open` attribute in place of `.show`, so a
    panel opened by the browser (`command="show-modal"`) works too. Tabler keeps its design: a panel
    is attached to the edge unless it has `.drawer-floating`, while upstream floats every one. The
    other differences from upstream are: `xxl` instead of `2xl` in the prefixes, the `swipe` option,
    `.drawer-narrow`, `.drawer-floating` and `.drawer-inset`. Left out: `.drawer-fit-content`, the
    bounce of a `static` panel, and `role="presentation"` on a responsive panel above its breakpoint.
24. **Tabler 2.0 is a superset of Bootstrap 6** (decided 2026-12-30). Markup and JavaScript
    written for Bootstrap 6 work on Tabler without changes: every name of the reference version
    exists in Tabler, and Tabler's own names and the names kept from 1.x live next to them. The
    reference version is `bootstrap@6.0.0-alpha.2` (npm tag `next`), pinned and moved on purpose.
    The compatibility surface is classes with their markup structure, the JavaScript API (data
    attributes, events, options, methods, exports) and the custom properties read at runtime, under
    `--tblr-` in place of `--bs-`; the Sass API is outside of it. This replaces "v5 class names with
    v6 architecture" as the direction of 2.0. The reasons are in
    `docs/adr/0001-bootstrap-6-compatibility-as-superset.md`, the terms in `GLOSSARY.md`.
    Measured on 2026-12-30 against the built CSS of `v2-dev` at 29e2c2292: 497 of the 3 578 classes
    of the reference version are missing (312 names, the rest are their variants), and 567 of its
    1 119 custom properties.
25. The names once listed as "not adopted" are added next to the 1.x ones (decided 2026-12-30):
    `.bg-1`…`.bg-4`, `.bg-subtle-*`, `.bg-muted-*`, `.fs-xs`…`.fs-6xl`, `.text-xs`…`.text-6xl`,
    `.max-w-*`, `.max-h-*`, `.underline-*`, `.link-10`…`.link-100`. None of them clashes with a 1.x
    name. `.fs-1`…`.fs-6` and `.mw-*` are unchanged. The text colours are the exception (changed
    2026-12-31, #4189): `.fg-*` replaces every `.text-*` class that sets a colour, with no alias, so
    `.text-*` is only for typography, as upstream. The other `.text-*` classes stay.
26. The largest breakpoint is authored as `2xl`, as upstream (decided 2026-12-30). `xxl:` goes on
    the frozen alias list with the 1.x names and leaves one major after 2.0. `css-escape-ident()` is
    needed after all, for the leading digit. This changes the `xxl` noted in decisions 22 and 23.
27. Colour tokens follow v6 by name (decided 2026-12-30). The role tokens `--{role}-base`, `-bg`,
    `-bg-muted`, `-bg-subtle`, `-border`, `-contrast`, `-fg`, `-fg-emphasis` and `-focus-ring` are
    the authored names; `--primary`, `--primary-text-emphasis` and `--primary-border-subtle` are
    aliases for one major; `-rgb` goes with phase 2 and `-lt` when the role tokens
    replace it (decision 35). The full
    `025`…`975` palette is emitted, computed with the upstream `color-mix()` formula from Tabler's
    base colours (step `500` is today's `--blue`), with the hues `amber`, `brown`, `pewter` and
    `violet` added as tokens. The roles `accent` (Tabler's indigo by default) and `inverse` (a dark
    surface with light text, flipped in dark mode) are added, with `.theme-subtle` and
    `.theme-border`; `light` and `dark` stay as roles of Tabler's own. A token is compatible when it
    is declared where v6 declares it and overriding it changes the component.
28. Plugins that Tabler wrote itself take the v6 API (decided 2026-12-30): `Combobox`,
    `Datepicker`, `OtpInput` and `Strength` accept the options, attributes, events and methods of
    v6, with Tabler's extensions as additions. `floatingConfig` is a second name of `positionConfig`
    — this adds to decision 7, which stays.
29. A component Tabler has under another name takes the v6 name, with Tabler's name as an alias for
    one major (decided 2026-12-30): `.tag` → `.chip`, in line with decision 5. `.badge-outline`
    comes back with the v6 definition, which reverses decision 14; `.badge-subtle`, `.avatar-stack`,
    `.avatar-img`, `.btn-xs` and `.btn-styled` are added.
30. A name that exists on both sides with a different meaning takes the meaning of v6 (decided
    2026-12-30). Tabler's version gets a new name and an upgrade-guide entry with a before and
    after; no alias is possible. These clashes are found on the v6 markup pages of decision 31, so
    there is no list of them yet.
31. Two proofs, and a release condition (decided 2026-12-30). First, one Gate that compares
    classes, custom properties and the JavaScript API (exports, options, events, attributes) with
    the pinned `bootstrap@6.0.0-alpha.2`. It has two files: a Baseline of deviations, each with its
    reason (`.bi` is one: it is the hook of Bootstrap Icons), and a list of gaps that may only
    shrink. Second, a set of preview pages with markup taken from the Bootstrap 6 documentation, one
    per component, checked in the browser and by screenshot, plus the upstream unit tests run on
    Tabler's plugins where the API is shared. A component is confirmed after both. **The list of
    gaps must be empty before 2.0 is released**, because a rename after the release needs another
    major. After 2.0 each new release of Bootstrap 6 is reviewed on its own: new names arrive in a
    minor, a renamed one gets an alias and waits for 3.0.
32. Which name Tabler teaches (decided 2026-12-30). Where Tabler's name is a one-major alias
    (`.tag`, `xxl:`, `--primary`), the docs, the preview, `shared/ui` and the class reference move
    to the v6 name, and the alias is only in the upgrade guide. Where both names stay for good
    (`.fs-1`…`.fs-6` and `.fs-xs`…`.fs-6xl`, `.mw-*` and `.max-w-*`), Tabler's own markup and
    examples keep the 1.x name and the class reference lists the v6 name as its equal. Revisit at
    3.0.
33. `.hstack` and `.vstack` take the Bootstrap 6 rules (phase 8, decided 2026-12-30): `.hstack`
    moves from `align-items: center` to `flex-start` and gets `flex: 1 1 auto`. This is a deliberate
    exception to "the values behind existing utilities do not change silently", with an
    upgrade-guide entry. The responsive variants (`md:hstack`, `md:vstack`) are container queries
    with no viewport fallback, unlike `.card-group`: they are new, so there is no 1.x layout to keep.
    One difference from upstream: the shared rule lists the classes by name instead of
    `[class*="hstack"]`, which also matches project classes.
34. `.space-*` and `.divide-*` take the Bootstrap 6 meaning (#3513, phase 8, decided 2026-12-30).
    `.space-*` sets a margin on every child except the last one, where 1.x made the container a flex
    box with a `gap`. `.divide-*` sets only the border, where 1.x added padding too, and
    `.divide-x-0` / `.divide-y-0` remove the border. This is a deliberate exception to "the values
    behind existing utilities do not change silently": the names stay and the behaviour changes, so
    no alias can cover it and it ships with an upgrade-guide entry. `.divide-x-1`…`.divide-x-6` and
    `.divide-y-1`…`.divide-y-6` keep the 1.x border and padding as deprecated aliases for one major.
    The rules are wrapped in `:where()`, as upstream, so a utility on the child wins. One difference
    from upstream: `.space-x` and `.space-y` without a number stay and use `$spacer`.
35. The `-lt` classes are removed in 2.0, not aliased (decided 2026-12-29): `.bg-{color}-lt`,
    `.stepper-{color}-lt`, `.steps-{color}-lt`, the `.ribbon.bg-{color}-lt` rule and `.banner-lt`.
    The soft tint comes from the theme classes: `.theme-{color} .theme-subtle` (the Bootstrap 6
    utility), `.stepper-subtle` and `.banner-subtle`. This is a deliberate exception to "every 1.x
    class stays". The `--{color}-lt` custom properties stay for now: `--theme-bg-subtle` points at
    them, and they go with the role tokens of decision 27.
    `.theme-subtle` is a deviation from the reference version on purpose: it is in the `helpers`
    layer, not in `utilities`, so a `.bg-*` or `.fg-*` class on the same element wins, as it did over
    the tint in 1.x. It also keeps its text color in `--fg`, mixed a little further than `--theme-fg`
    for contrast on the tint.
36. Overlays share one look (decided 2027-01-02). The header and the footer of a drawer take the
    padding, background and alignment of a dialog, as upstream, where both use the same mixins. Unlike
    upstream, `--drawer-padding-y` sets only the body; the header and the footer have their own tokens. The
    popover body takes the horizontal padding of its header, and its edge matches a menu. Titles of
    dialogs and drawers have a 24px line, and 12px text in overlays and form hints a 16px line. The
    values behind existing classes change, so it ships with an upgrade-guide entry.
37. Pagination, disabled controls and secondary text each have one value (decided 2027-01-02).
    Pagination reads the `--btn-input-*` scale, as upstream, so it grows from 27/32/51px to
    32/40/48px, and `.pagination` wraps by default. Every disabled control and its label reads
    `--control-disabled-opacity`. The value stays Tabler's `0.5` (upstream `.65`); the close button
    and the carousel controls keep `0.25`, because they are already faded at rest. Secondary text is
    `--secondary-color` in the components and in `.fg-secondary`; `--secondary` stays the theme
    color. The values behind existing classes change, so it ships with an upgrade-guide entry.

Open:

6. The drawer navbar ships as an option for the horizontal navbar. Still open: does it become the
   default in the layouts, in place of the Collapse navbar?
16. Container-query components (`.card-group`, `.list-group-horizontal-*`): 2.0 ships the upstream
    `@container` rules plus a viewport fallback for groups with no `.contains-*` ancestor, so 1.x
    markup needs no change. Keep that fallback (default `true`) for all of 2.x, or flip
    `$enable-container-query-fallback` to `false` in a later major to match upstream ("stacked
    without a query container")? Making the component, or a common wrapper, a query container by
    default was rejected for now: in Chrome 123–128 and other browsers of the range supported at
    the time (the floor is Chrome 138 since 2026-12-29, so this reason needs a new check)
    `container-type` also makes a stacking context and a containing block, and the element can no
    longer be sized by its content.
17. Animation above the browser baseline: Collapse animates only with `interpolate-size`, and a
    toast has no fade-out where `display` is not animated (Firefox). Other browsers of the supported
    range open and close at once, where 1.x animated everywhere. Accept this as progressive
    enhancement, or keep a JavaScript path for Collapse in browsers without `interpolate-size`?
18. Helper classes of the CSS transitions: `.collapsing` stays because the navbar needs it;
    `.showing` and `.hide` on a toast are kept only for project CSS. Keep them for 2.x or remove
    them as upstream did? And an open `.collapse-horizontal` is now `width: fit-content`, as
    upstream: accept the layout change, or keep the 1.x width and let the animation run to the
    container?

## 6. Task board

One PR per task unless noted. Size: S under a day, M a few days, L a week or more. "Gate" is the
proof the PR must carry per `.agents/rules/v2.mdc`. Order inside a group is the suggested order.

### 6.1 Ready now — no open question involved

**Start with the light ones, in this order:** #2969, #2977, #2970, #2971, #2972, #2973, #2974, then
#2975 and #2976 with their docs parts left out. Documentation (the upgrade guide, the docs pass and the
docs halves of #2975 / #2976) is deliberately last; the heavy phases (Sass split, oklch, component
parity, native components) wait until the light ones are in and get their issues then. The Floating UI
PR #2966 is parked.

| Issue | Phase | Task | Files | Gate | Size |
| --- | --- | --- | --- | --- | --- |
| #2966 (PR) | 5 | Finish Floating UI: apply the parked `boundary: viewport/document` fix (stash on the branch, tests green), reworded changeset, merge | `core/js/src/bootstrap/util/floating-ui.ts`, `dropdown.ts`, `tooltip.ts` | vitest, tsc | S |
| #2969 | 1 | `_index.scss` per directory (`ui/`, `forms/`, `mixins/`, `layout/`, `utils/`) and route `tabler.scss` through them | `core/scss/**/_index.scss`, `tabler.scss` | byte-identical `tabler.css` | S |
| #2977 | 1 | `defaults()` and `tokens()` mixins; card, badge and avatar converted to per-component token maps (`$card-tokens` rendered on `.card`) as the reference pattern; further components as small follow-up PRs | `core/scss/mixins/**`, `core/scss/ui/_cards.scss`, `_badges.scss`, `_avatars.scss`, `_variables.scss` | byte-identical `tabler.css`, SCSS unit tests | S |
| #4094 (PR) | 1 | Split `_settings` / `_variables` / `_variables-dark` / `_maps` into `_config` / `_colors` / `_theme`; the forward hub is renamed to `_tokens.scss`; variables read by one component move into its partial | `core/scss/_config.scss`, `_colors.scss`, `_theme.scss`, `_tokens.scss`, `_variables.scss`, every partial | byte-identical `tabler.css`, zero `html-diff` | L |
| #4123 (PR) | 1 | Remove RFS: the engine in `mixins/bootstrap/_rfs.scss` is deleted and font sizes are plain declarations, since `$enable-rfs` was `false` and nothing fluid was emitted; `font-size()` and `rfs()` stay as deprecated aliases; a fluid size is a `clamp()` value on the variable | `core/scss/mixins/**`, `core/scss/bootstrap/**`, `_variables-deprecated.scss`, `UPGRADE.md` | byte-identical `core/dist/css/*.css` | S |
| #2972 | 3 | One `focus-ring()` mixin over `--focus-ring*` tokens, replacing 46 `*-focus-box-shadow` sites; same values for now | `core/scss/mixins/**`, `core/scss/ui/**`, `_config.scss` | byte-identical `tabler.css` | M |
| #2970 | 3 | Numeric `$radii` map and `--radius-0…9`, with `$border-radius-*` and `.rounded-*` mapped to today's values | `_config.scss`, `_props.scss`, `_utilities.scss` | byte-identical `tabler.css` | S |
| #3016 | 3b | Cascade `@layer` with the flat v6 layer order, per-partial wrapping, `input-group`/`validation` hoisted to `components`, vendors and `@property` unlayered, utilities without `!important`; docs and upgrade-guide entry | `core/scss/_layers.scss`, `bootstrap/**`, `ui/**`, `layout/**`, `helpers/**`, `utils/**`, `_utilities.scss`, `_extends.scss`, `_config.scss`, docs customisation page | zero `html-diff`, screenshots, `getComputedStyle` comparison, utility-beats-component control test | M |
| #2974 | 4 | Logical properties on the block axis of spacing and border utilities (inline axis is already logical), class names unchanged; keep rtlcss and `--dir` for transforms | `core/scss/_utilities.scss`, `_extends.scss`, `bootstrap/_spinners.scss` | diff limited to renamed properties in `tabler.css` and `tabler.rtl.css`, zero `html-diff` | S–M |
| #2973 | 5 | ScrollSpy on `IntersectionObserver` with an activation line; drop the deprecated `offset` and `method` options | `core/js/src/bootstrap/scrollspy.ts`, its spec | vitest, preview smoke | M |
| #2976 | 5 | ESM only: remove the UMD scripts from `core/package.json`, fix `exports`, document `<script type="module">` and the loss of `window.tabler` in the upgrade guide | `core/package.json`, `core/.build/vite.config.mts`, `docs/content/**` getting started | build, preview pages still initialise plugins | M |
| #2975 | 8 | Additive utilities: `.contains-inline` / `.contains-size`, `.grid-cols-*`, `.place-items`, `.justify-items`, `.shadow-xs…xl`, `.border-keyline` | `core/scss/_utilities.scss`, docs utility pages, `classnames` front matter | `check-markup-classes` baseline extended | M |
| ~~—~~ done | 8 | ~~`breakpoint-prefix()` and every call site moved to a leading prefix, the four nested `&#{$infix}` blocks unrolled, `breakpoint-infix()` kept only as a deprecated alias in `mixins/_deprecated.scss`, print and state variants moved to prefixes as well (including the hand-written `.hover\:shadow-*`), plus the compatibility plugin and its frozen class list~~ | `core/scss/mixins/**`, `bootstrap/**`, `ui/_tables.scss`, `layout/_navbar.scss`, `helpers/_helpers.scss`, `utils/_shadow.scss`, `.build/postcss-legacy-classes.ts`, `.build/legacy-class-map.txt` | per-class behaviour comparison over every bundle, SCSS unit tests | L |
| ~~—~~ done | 8 | ~~Codemod over our own markup (923 names in 157 files) plus the agent rules and the policy reviewer, which stated the opposite naming rule~~ | `.build/codemod-class-prefix.ts`, `preview/**`, `docs/**`, `shared/**`, `core/js/tests/**`, `screenshots/**`, `.agents/**` | inverse-rename equality against the pre-codemod tree, `check-markup-classes` | M |
| ~~—~~ done | 8 | ~~`classnames` front matter and prose on the dropdown, list-group, modal, offcanvas, table and llms pages, which no codemod reaches~~ | `docs/content/**` | docs build, `check-markup-classes` | M |
| #2971 | 6 | Framework icons drawn with `mask-image` and a colour from CSS. Done: check, radio, switch, close button, navbar toggler, carets, carousel controls, table sort, number input, date picker, tree, list markers, file icon, and the marks of `.form-colorinput`, `.form-imagecheck` and `.form-selectgroup-check`. Kept as `background-image`, with their `-dark` twins: the `.form-select` arrow and the validation icons, because `<select>`, `<input>` and `<textarea>` have no pseudo-element to mask (Bootstrap v6 keeps `--control-select-bg-dark` for the same reason); `.btn-close-white` kept as an empty alias | `core/scss/bootstrap/forms/**`, `bootstrap/_navbar.scss`, `_carousel.scss`, `ui/forms/**`, `ui/_close.scss` | visual review light/dark, `check:css-vars` | S–M |
| — | 0 | Lift the reusable parts of upstream `skills/bootstrap-v5-v6-migration/SKILL.md` into our notes; start the 2.0 section of `UPGRADE.md` with the browser baseline (the Bootstrap 6 floors) and the ESM-only note | `UPGRADE.md`, `.agents/` | none | S |
| — | 2 | Colours on `oklch()` + `color-mix(in lab)`, `--theme-bg/fg/border/contrast` and `.theme-*`, ~~remove the 52 `--tblr-*-rgb` sites~~ (done, #4216); `.btn-primary` etc. keep emitting via the theme tokens | `_colors.scss`, `_theme.scss`, `_props.scss`, `core/scss/ui/**` | contrast gate, dark mode screenshots, hand-reviewed `html-diff` | L |
| — | 9 | Component parity table for `.avatar`, `.chip`, `.steps`→`.stepper`, `.progress`, `.status` against v6 (via the `bootstrap-v6-reference` agent); then one rework PR per component with the old names aliased | planning notes, then `core/scss/ui/_avatars.scss`, `_chips.scss`, `_steps.scss`, `_progress.scss`, `_status.scss` | `check-markup-classes`, `classnames`, changeset | S + 5×M |
| — | 6 | Done: Modal on native `<dialog>` under the v5 names, events and data attributes, on the shared `DialogBase`; the v6 dialog variants under `.modal-*` names: `.modal-slide-up`, `.modal-slide-down`, `.modal-instant`, the `modal` option with `.modal-nonmodal`, and `cancel.bs.modal`. Kept from Tabler instead of the v6 form: `.fade` turns the transition on, sizes and `.modal-dialog-scrollable` stay on `.modal-dialog`, a second modal replaces the first or stacks on it (no `.dialog-swap-in`), `.modal-open` stays on `<body>` | `core/scss/bootstrap/_modal.scss`, `core/scss/ui/_modals.scss`, `core/js/src/bootstrap/modal.ts`, `dialog-base.ts`, `shared/ui/Modal.astro`, docs modal page | vitest (`modal.spec.ts`, `dialog-base.spec.ts`), `modal-variants.test.mjs`, a11y checklist in the browser | L |
| — | 6 | Done: Modal renamed to Dialog with the v6 markup, classes, `--dialog-*` tokens, `data-bs-toggle="dialog"`, `*.bs.dialog` events and the `Dialog` export; `util/backdrop.ts` deleted. The row above describes the state before it | `core/scss/bootstrap/_dialog.scss`, `core/scss/ui/_dialogs.scss`, `core/js/src/bootstrap/dialog.ts`, `shared/ui/Dialog*.astro`, docs dialog page | `dialog.spec.ts`, `dialog.test.mjs`, a11y checklist in the browser | L |
| — | 6 | Done: Offcanvas on the same `DialogBase` as the dialog (shown state, `showModal()` / `show()`, Escape, native `cancel` and `close`); no change in behaviour | `core/js/src/bootstrap/offcanvas.ts`, `dialog-base.ts` | `offcanvas.spec.ts` unchanged | M |
| — | 6 | Done: Offcanvas renamed to Drawer with the v6 classes, `--drawer-*` tokens, `data-bs-toggle="drawer"`, `*.bs.drawer` events and the `Drawer` export (decision 23), plus `.drawer-fullscreen`, `.drawer-translucent` and `.drawer-instant`. The rows around it use the names from before it | `core/scss/bootstrap/_drawer.scss`, `core/scss/ui/_drawer.scss`, `core/js/src/bootstrap/drawer.ts`, `shared/ui/Drawer*.astro`, docs drawer page | `drawer.spec.ts`, `drawer.test.mjs`, browser check in light, dark and RTL | M |
| — | 6 | Done: the sheet variant, `.offcanvas-sheet` with the v6 name `.drawer-sheet` as an alias — CSS only, as upstream: a bottom panel with rounded top corners, capped at `--offcanvas-sheet-width` from `lg` | `core/scss/ui/_offcanvas.scss`, `_variables.scss`, `shared/ui/Offcanvas.astro`, offcanvas demo and docs pages | SCSS test, preview check on phone and desktop widths, light and dark | S |
| — | 6 | Carousel on CSS scroll snap; `autoplay` and `ends` options (`wrap`, `stop`, `loop`); multi-item slides (`--carousel-items`, `-gap`, `-peek`, `.carousel-center`, `.carousel-auto`) and `.carousel-overlay`; removed classes handled per question 8 | `core/scss/bootstrap/_carousel.scss`, `core/js/src/bootstrap/carousel.ts` | preview smoke, keyboard pass | M |
| — | 6 | Done: drawer navbar under the v5 names (`.offcanvas` panel in `.navbar`, `data-bs-toggle="offcanvas"`), next to the Collapse navbar, which stays the default; `aria-expanded` kept in step on offcanvas triggers; `navbarDrawer` layout option | `core/scss/bootstrap/_navbar.scss`, `core/scss/layout/_navbar.scss`, `core/js/src/offcanvas.ts`, `shared/components/navbar/**` | sass tests, vitest browser test, preview smoke | M |
| — done | 5 | Dropdown submenus as in the v6 Menu: the `.submenu` wrapper around a `.dropdown-item` and a nested `.dropdown-menu`, the `submenuTrigger` and `submenuDelay` options, arrow keys and the safe triangle. `.submenu` is the v6 name, taken as it is because v5 has no class for it; the item and menu classes kept their v5 names until the Menu rename below | `core/js/src/bootstrap/menu.ts`, `core/scss/bootstrap/_menu.scss`, `shared/ui/Submenu.astro`, `docs/content/ui/components/menu.mdx` | vitest, preview smoke, keyboard pass | M |
| — done | 5 | Dropdown → Menu, as in v6: `.menu`, `.menu-item`, `.menu-header`, `.menu-divider`, `data-bs-toggle="menu"`, `*.bs.menu`, the `Menu` export and `data-bs-placement` on the toggle in place of `.dropup`/`.dropend`/`.dropstart`/`.dropdown-menu-end`. No aliases. `.menu-toggle` stays as Tabler's caret class | `core/js/src/bootstrap/menu.ts`, `core/scss/bootstrap/_menu.scss`, `shared/ui/Menu.astro`, `docs/content/ui/components/menu.mdx` | vitest, sass-true, preview smoke | L |
| — | 5 | Delete `util/focustrap.ts` and `util/scrollbar.ts` once nothing uses them (`util/backdrop.ts` is gone) | `core/js/src/bootstrap/util/**` | vitest | S |
| — | 8 | Done: `.card-group` and `.list-group-horizontal-*` on `@container` (upstream rules), with a media-query fallback outside a query container (`container-breakpoint-up-or-media()`, `$enable-container-query-fallback`) | `core/scss/bootstrap/_card.scss`, `_list-group.scss`, `mixins/_mixins.scss`, `_config.scss`, docs card / list group / container queries pages | SCSS tests, preview and docs check at several widths, by-design CSS diff | S |
| — | 8 | Done: the flexbox grid on native `gap` (alpha 2): no negative row margins, no column gutter padding, column widths and offsets subtract the gaps; class names and gutter sizes unchanged | `core/scss/mixins/bootstrap/_grid.scss`, `core/scss/ui/_grid.scss`, `UPGRADE.md` | SCSS tests, layout comparison of preview, docs and screenshots pages at several widths and in RTL | M |
| — | 7 | Done: the v6 `Range` plugin on a `.form-range` wrapper with `.form-range-input` (filled track, value bubble, ticks from a `<datalist>`), additive: `.form-range` on the input is unchanged and the `range-slider` component stays | `core/js/src/bootstrap/range.ts`, `core/scss/bootstrap/forms/_form-range.scss`, `shared/ui/FormRange.astro`, preview and docs range pages | browser tests in Chromium, Firefox and WebKit, SCSS tests, plain `.form-range` pixel-identical, zero `html-diff` on existing pages | M |
| — | 8 | `.hstack` and `.vstack` with the v6 rules (decision 33), responsive variants on container queries and `.stack-container` | `core/scss/helpers/_helpers.scss`, docs gap / container queries pages, upgrade guide | SCSS tests, layout comparison of the pages with stacks on the old and new CSS | S |
| #3513 | 8 | `.space-*` and `.divide-*` with the v6 meaning (decision 34), responsive variants, and the `child-selector` option of the utilities API | `core/scss/_utilities.scss`, `mixins/bootstrap/_utilities.scss`, `ui/_grid.scss`, `_deprecated.scss`, docs space / divide pages, upgrade guide | SCSS tests, layout comparison of preview and docs pages on the old and new CSS | S |
| — | 8 | Done: `.not-prose` opts a block out of `.prose` (and `.markdown`), with the upstream `:not(:where(.not-prose, .not-prose *))` suffix on every prose rule, so specificity stays the same. Tabler adds a reset of the inherited `font-size` and `line-height` in the `reboot` layer, because its `.prose` is larger than the body text | `core/scss/ui/_markdown.scss`, `_extends.scss`, docs and preview prose pages | `not-prose.test.mjs`, computed-style comparison of the prose page on the old and new CSS (0 differences), by-design CSS diff | S |
| — | 5 | Done: Collapse and Toast animate from CSS (`interpolate-size`, `@starting-style`, discrete `display`); the JavaScript no longer measures or sets a size; `.collapsing` and `.showing` kept on the element | `core/scss/bootstrap/_transitions.scss`, `_toasts.scss`, `ui/_toasts.scss`, `core/js/src/bootstrap/collapse.ts`, `toast.ts`, `UPGRADE.md`, docs toast page | vitest in Chromium, Firefox and WebKit, preview check with reduced motion | S |
| — | 5 | The same pattern for tooltip, popover, dropdown, tab panes and alert: fade from `@starting-style`, no `reflow()` in the plugin | `core/scss/bootstrap/_tooltip.scss`, `_popover.scss`, `_dropdown.scss`, `_nav.scss`, `core/js/src/bootstrap/tooltip.ts`, `tab.ts`, `alert.ts` | vitest, preview smoke | M |
| — | 10 | 2.0 upgrade guide with before/after per breaking change, `classnames` updates, extended `check-markup-classes` baselines, changesets per phase | `UPGRADE.md`, `docs/content/**` | docs build, link gate | M, grows with each task |

Dependencies: #2977 after #2969; the Sass split after #2977. #2972 and #2970 can land before the
Sass split (in `_variables.scss`, moved later). oklch after the Sass split; #3016 (`@layer`, 3b) after oklch and before #2974; the component parity
reworks after oklch (they use theme tokens). Modal → offcanvas → deleting the `util/*` helpers. The
upgrade guide runs alongside everything. The phase 8 `breakpoint-prefix()` task needs #3028 (landed)
and should go in before the codemod, so the gate can police the sweep.

### 6.2 Waiting on a decision (section 5)

| Open question | Task once answered |
| --- | --- |
| 6 drawer navbar as the default | either nothing, or `navbarDrawer` on by default in `shared/layouts/` and new markup in the docs examples |

Questions 16, 17 and 18 of the open list have no task until they are answered. None of the open
questions concerns Bootstrap 6 compatibility.

### 6.3 Bootstrap 6 compatibility (decisions 24–32)

In this order. Each row is one or more PRs into `v2-dev`, in the 2.0 milestone. No issues yet.

| Step | Task | Files | Gate | Size |
| --- | --- | --- | --- | --- |
| ~~1~~ done | The compatibility Gate: `pnpm run check:bootstrap`, with `bootstrap@6.0.0-alpha.2` as a pinned dev dependency; compares classes, custom properties with the element they are declared on, and the JavaScript API; a Baseline of deviations with reasons and a list of gaps that may only shrink. On 2027-01-02, with the accordion done, the list has 1 978 gaps (the Gate prints the current number): 1 401 classes (320 of them only the `2xl:` spelling of an `xxl:` class), 567 custom properties, 4 methods, 3 events and 3 data attributes | `core/.build/check-bootstrap.ts`, `bootstrap-surface.ts`, `bootstrap-baseline.txt`, `bootstrap-gaps.txt` | the Gate itself, with a test over a small fixture | M |
| 2 | Tokens: the v6 role tokens as authored names with the 1.x aliases; the `025`…`975` palette and the four new hues; the `accent` and `inverse` roles, `.theme-subtle`, `.theme-border`; component tokens declared where v6 declares them | `core/scss/_colors.scss`, `_theme.scss`, `_props.scss`, `core/scss/ui/**` | gaps list, `check:css-vars`, contrast gate, dark mode screenshots | L |
| 3 | Utilities and scales: `.fg-*` in place of the `.text-*` colours (#4189; `.fg-4`, `.fg-bg` and the `accent` and `inverse` colours wait for the tokens), `.bg-1`…`.bg-4`, `.bg-subtle-*`, `.bg-muted-*`, `.fs-xs`…`.fs-6xl`, `.text-xs`…`.text-6xl`, `.max-w-*`, `.max-h-*`, `.underline-*` and `.link-N` (#4220, with every step of the opacity utilities), the keys `7`…`12`, `.rounded-6`…`.rounded-9` and `.rounded-size-*`, `.z-*`, `.w-min` / `-max` / `-fit`, the responsive `.hstack`, `.vstack`, `.divide-*`, `.space-*`; `2xl` authored with `xxl:` on the frozen alias list | `core/scss/_utilities.scss`, `_config.scss`, `mixins/**`, `.build/legacy-class-map.txt`, docs utility pages | gaps list, per-class comparison that no 1.x class changed except the removed `.text-*` colours, `check-markup-classes` | L |
| 4 | Components, one PR each: done: the accordion with the v6 names, `.accordion-sm`, `.accordion-gap` (`.accordion-tabs` is an alias), `.accordion-icon` (`.accordion-button-toggle` is an alias) and the v6 tokens; `.tag` → `.chip`; avatar (`.avatar-stack`, `.avatar-img`, `.avatar-status` with `.status-online` and the others); `.badge-subtle` and `.badge-outline`; `.btn-xs`, `.btn-styled`; `select.form-control`; `.btn-check` on the `<label>`; `.carousel-icon-*` and `.carousel-playing`; the `*-instant` and `*-translucent` variants; `.table-stacked`, `.table-card`, `.icon-link`, `.spinner-sm`, `.breadcrumb-link`, `.nav-pills-vertical` | `core/scss/bootstrap/**`, `core/scss/ui/**`, `shared/ui/**`, docs and preview pages | gaps list, `classnames`, a11y checklist for the accordion, changeset | 10×S–M |
| 5 | JavaScript: the v6 API in `Combobox` (`allowCustom`, `createOnBlur`, `separator`, `getValues` and the other methods), `Datepicker` (`data-bs-toggle="datepicker"`, `toggleElement`, `showOnFocus`), `OtpInput` (`pasteTransformer`), `Strength` (`strengthChange`, `getStrength`); `floatingConfig`; the `container` and `strategy` options and `data-bs-menu-constrained` / `-stacked` of the Menu; the four plugins exported next to the others | `core/js/src/**`, `core/js/tests/**` | vitest, gaps list | 4×M |
| 6 | The v6 markup pages in the preview, one per component, with markup from the Bootstrap 6 documentation; the upstream unit tests run on Tabler's plugins; then the upgrade guide | `preview/pages/**`, `core/js/tests/**`, `docs/content/ui/getting-started/upgrade/**` | browser check and screenshots per page, vitest, docs build | L |
