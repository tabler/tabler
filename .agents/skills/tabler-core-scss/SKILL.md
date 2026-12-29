---
name: tabler-core-scss
description: >-
  Write or change styles in `core/scss/` — the framework itself. Use whenever a
  component needs a new class, modifier, size or colour variant, when a Sass or
  CSS custom property is added or renamed, when dark mode or RTL behaviour is
  involved, and before touching `_config.scss`, `_theme.scss`, `_variables.scss`, `_props.scss` or anything
  under `core/scss/ui/`. Covers where a style goes, the custom-property
  pattern and its build-time `--tblr-` prefix, dark mode, RTL, the docs
  markers, the SCSS unit tests and the lint/size gates.
metadata:
  internal: true
---

# Styles in `core/scss`

`core/scss` is the product: a class that ships here is public API for every Tabler user. Components in `shared/ui` only assemble the class names defined here.

## 1. Where a style goes

| Path | Holds |
| --- | --- |
| `ui/_*.scss` | components — `.badge`, `.card`, `.steps`, one file per component |
| `layout/_*.scss` | page chrome — `root`, `core`, `navbar`, `page`, `footer`, `dark`, `animations`, `accessibility` |
| `utils/_*.scss` | utility classes — colors, background, text, sizing, shadow, opacity, scroll, hover |
| `mixins/`, `helpers/` | mixins, functions, the utilities API |
| `bootstrap/` | Tabler's managed copies of Bootstrap's own partials |
| `vendor/` | overrides for third-party plugin CSS |
| `tests/` | sass-true unit tests (see section 8) |

Entry points: `tabler.scss` (which forwards `_core.scss`, then `_extends.scss` last), plus the standalone bundles `tabler-flags`, `tabler-fonts`, `tabler-marketing`, `tabler-payments`, `tabler-props`, `tabler-socials`, `tabler-themes`, `tabler-vendors`.

Each directory has a forward-only `_index.scss` barrel (`bootstrap/`, `layout/`, `ui/`, `utils/`, `helpers/`, `marketing/`, `vendor/`). `_core.scss` forwards the barrels, not individual partials. A new partial is not compiled until it is `@forward`ed from its directory's `_index.scss` (or, for a barrel-less path like `fonts/webfonts`, directly from `_core.scss` or the bundle it belongs to). Add the `@forward` in the position the load order requires — ordering constraints between partials are noted as comments in the barrels (`bootstrap/root` before `props`, `layout/dark` after `layout/root`, `ui/steps` before `ui/type`, `extends` last). `helpers/`'s rules live in `helpers/_helpers.scss`; its `_index.scss` only forwards that.

**Cascade layers.** `_layers.scss` declares the order once (`colors, config, root, reboot, layout, content, forms, components, custom, helpers, utilities`, the Bootstrap v6 names) and every CSS-emitting partial wraps its rules in one top-level `@layer x { … }` block: `ui/*`, `bootstrap/_buttons` … `_toasts`, `layout/_navbar`, `_page`, `_core` → `components`; `bootstrap/forms/*` and `ui/forms/*` → `forms`, except the ones that restyle a component (`_input-group`, `_validation`, `_form-number-input`, `_combobox`, `_phone-input`), which sit in `components`; `type`, `images`, `tables`, `ui/typo` → `content`; `containers`, `grid`, `ui/_grid` → `layout`; `helpers` → `helpers`; `utils/*` and `utilities/_api` → `utilities`. A rule that must beat another layer goes into its own top-level block of that layer in the same file (`.divide-*` in `ui/_grid`, the thumb width in `ui/_carousel`). Never nest a named layer in another: `@layer components { @layer helpers { … } }` creates the sub-layer `components.helpers`, which loses to the rest of `components`. Keep outside the block: `@use`, `$variables` (a list appended to inside a block needs `!global`), `@mixin`/`@function`, `@property`, `@keyframes`, `@font-face`, and a rule that `@extend`s something (give it a nested `@layer` for its own declarations, as `_deprecated.scss` does). The `:root` token files (`bootstrap/_root`, `_props`, `layout/_root`, `tabler-themes`), `layout/_dark.scss` and `vendor/*` stay unlayered; a token set on `<html>` or `:root` must be unlayered too, or the `:root` default beats it. In `vendor/*` only Tabler's own components (map markers) are layered: a layered override of a library loses to the library. Utilities carry no `!important` — the `utilities` layer wins by order — so do not add one, and remember that a layered `!important` beats every later layer and every project rule. A partial with no block is still compiled, just unlayered, so a forgotten wrapper shows up as a rule that beats every utility; `scss/tests/cascade-layers.test.mjs` catches that.

The module graph uses `@use` / `@forward`: a partial starts with `@use '../tokens' as *`, which is the hub forwarding `config`, `colors`, `theme`, `variables`, `variables-deprecated`, `mixins` and `utilities`. The layers load in that order and each one reads only the ones before it: `_config.scss` (flags and scales with no color in them; the functions in `mixins/` read it, so nothing in it may call one), `_colors.scss` (the palette), `_theme.scss` (what the colors mean, the dark values and the maps the utilities read), `_variables.scss` (values that more than one component reads). Cross-module `@extend` rules must stay in `_extends.scss`, which loads last.

## 2. The component pattern

Every themeable value is a **custom property on the component's root class**, seeded
from a Sass variable so users can retheme without recompiling. Declarations below
read `var(--badge-*)`, never the Sass variable directly.

The root-class tokens come from **one per-component map**, declared in the partial and
rendered with `tokens()` (both helpers live in `core/scss/mixins/`, forwarded through
`tokens`):

```scss
@use '../tokens' as *;

// stylelint-disable custom-property-no-missing-var-function -- token-map keys are dashed-idents by design
// scss-docs-start badge-css-vars
$badge-tokens: () !default;
$badge-tokens: defaults(
  (
    --badge-padding-x: $badge-padding-x,
    --badge-font-size: $badge-font-size,
    --badge-line-height: 1,
  ),
  $badge-tokens
);
// scss-docs-end badge-css-vars
// stylelint-enable custom-property-no-missing-var-function

.badge {
  @include tokens($badge-tokens);
  display: inline-flex;
  padding: var(--badge-padding-y) var(--badge-padding-x);
  font-size: var(--badge-font-size);
}
```

- `defaults($defaults, $overrides)` merges the two maps; `defaults()` and `tokens()` are
  ported from Bootstrap v6. One mechanism now covers both override paths: compile-time
  `@use 'tabler' with ($badge-tokens: (--badge-font-size: 1rem))` and runtime
  `.badge { --badge-font-size: 1rem }`. Setting a key to `null` in the override removes the token.
- Map values point at the existing `!default` Sass variables (`--badge-font-size: $badge-font-size`),
  so `$badge-*` overrides keep working and the variables stay "used" for `lint:scss:vars`.
- When a component has rules in both `bootstrap/` and `ui/` (or `layout/`), keep one map with all custom properties above the rule in `bootstrap/`, as in `bootstrap/_modal.scss`. The size and color classes come after it and still win.
- Do not set a custom property again on the same class in `ui/`: that rule comes later, so it would also beat the modifiers from `bootstrap/`, such as `.btn-link` and `.btn-sm`.
- A font size is a plain value (`--x-font-size: $x-font-size`, `font-size: var(--x-font-size)`). RFS is gone: do not use the deprecated `font-size()` or `rfs()` mixins. A fluid size is a `clamp()` value.
- Moving existing custom properties into a map must not change the compiled CSS. Keep their order, build before and after and compare `dist/css`. Add the map to the list in `tests/token-maps.test.mjs` and in `docs/content/ui/getting-started/customize.mdx`.
- A value with no reason to be overridden can be a literal (`--badge-line-height: 1`).
- The `custom-property-no-missing-var-function` lint fires on the map keys when the same
  name is also declared literally in a modifier ruleset in the file — wrap the map in the
  `stylelint-disable`/`enable` pair shown above.
- **Only the root class gets a map.** Modifiers still set custom properties inline
  (`.badge-sm { --badge-font-size: … }`), and so do one-off tokens on sub-elements.
- A Sass variable that only this component reads is declared with `!default` at the top of its partial, after the `@use` lines and inside `// scss-docs-start <name>-variables` markers. A variable that another partial, a mixin or a utility reads too goes to `_variables.scss`; a flag or a scale goes to `_config.scss`, a color to `_colors.scss`, a theme value and its dark-mode counterpart to `_theme.scss`.
- Never `@use` one component partial from another to read its variable: move the variable to `_variables.scss` instead. Only the hub is configured by `@use 'tabler' with (…)`.
- A partial that `tabler.scss` does not forward (`ui/_flags`, `ui/_payments`, `ui/_social`, `vendor/*`, `marketing/*`) keeps its `!default` variables in `_variables.scss`, so `@use 'tabler' with (…)` can still set them.
- Most `ui/` components now use this pattern (`$<component>-tokens`). A few small ones still
  declare one or two custom properties inline at the top of the root rule
  (`--icon-size: #{$icon-size};`) — that is fine; reach for a map once there is a cluster.
- Keep the map value bare (`--card-bg: $card-bg`); only wrap it in `#{…}` when it is a
  function call or an interpolated expression (`--alert-bg: #{color-transparent(…)}`).

## 3. Custom properties are authored bare

Write `--badge-bg`, not `--tblr-badge-bg`. The public `--tblr-` prefix is added at build time by the stylesheet pipeline, `.build/stylesheet-pipeline.ts` (a postcss pass).

The consequence to remember: **names owned by third-party libraries must not be prefixed.** `cssVarIgnore` lists them (`--bs-`, `--fc-`, `--apx-`, …). Prefixing one detaches the theming with no error anywhere — the library keeps reading its own name and simply never sees the value. When a vendor override introduces a new foreign name, add it to `cssVarIgnore`; `core/scss/tests/css-var-prefix.test.mjs` snapshots every custom property of `tabler-vendors.scss`, so a missing entry shows up as a `--tblr-`-prefixed foreign name in the snapshot diff.

The snapshot moves in the other direction too. A vendor override that starts reading a Tabler name (`var(--success)`, `var(--form-valid-border-color)`) adds a correctly prefixed `--tblr-*` entry, and the test fails until the snapshot is refreshed. Read the diff: every new name is one Tabler owns → `pnpm --dir core exec vitest run --config vitest.scss.config.mjs -u` and commit the `.snap`; a name a library owns → `cssVarIgnore`, never `-u`.

Global properties (`--dir`, colours, fonts, spacing) live in `_props.scss`, which emits them on `:root, :host`.

## 4. Dark mode

- Colour pairs are expressed with `light-dark()` where possible (`_theme.scss`, `layout/_root.scss`), so one declaration covers both modes.
- What cannot be expressed that way goes to the `*-dark` variables in `_theme.scss`, or to `layout/_dark.scss` for the visibility helpers.
- Dark mode is keyed on `.theme-dark`, `[data-bs-theme='dark']` and `[data-theme='dark']` — match all three when you add a selector, and keep the whole block behind `@if $enable-dark-mode`.

## 5. `data-tblr-*` in selectors

Since 1.5 every attribute a user writes works with `data-bs-*` and `data-tblr-*` alike (`tabler-core-js`, section 4). A selector on one of them (`[data-bs-target]`, `[data-bs-toggle='…']`, `[data-bs-map-action]`, `form[data-bs-validate]`) must match the alias too, or the JS works and the element is left unstyled.

- Write both in a selector list, or use `:is([data-bs-x], [data-tblr-x])` inside a compound selector.
- In a rule that uses `:has()`, do not end the selector with `:is()`: `has-selectors.test.mjs` treats that part as matching any element and fails. List both spellings instead.
- Attributes the JS writes (`data-bs-popper`, `data-bs-strength`) and the `<html>` settings (`data-bs-theme`, `-layout`, `-sidebar`, `-navbar-*`) stay `data-bs-*` only.

## 6. RTL

There is no RTL build: one stylesheet serves both directions, so every rule has to follow `dir="rtl"` on its own. **Do not write a physical `left` / `right` value** for anything that should mirror. `--dir` is `1`, and `-1` under `[dir=rtl]` (`_props.scss`).

1. **Logical property first.** `margin-inline`, `padding-inline-start`, `inset-inline-end`, `border-start-start-radius`, `text-align: start`. Nothing else is needed. The `border-*-radius` mixins already emit logical corners (`border-start-start-radius`), so use them instead of a four-value `border-radius`, and split a four-value `margin` into `margin-block` and `margin-inline`.
2. **No logical form → `--dir` multiplier.** This covers `transform`, `background-position`, `mask-position`, `transform-origin` and a `box-shadow` offset.
3. **A rule for one direction only → `&:dir(rtl)`**, as in `ui/_rating.scss` and `bootstrap/_reboot.scss`.

Write the value with the helpers in `mixins/_functions.scss` (`dir-functions`), not a hand-written `calc()`:

| Value | Helper | Output | Example |
| --- | --- | --- | --- |
| `translateX` / `translate` X, `rotate` angle, `box-shadow` X offset | `dir-flip(X)` | `calc(var(--dir) * X)` | `ui/_steps.scss`, caret mixin, `layout/_navbar.scss` |
| `background-position` / `mask-position` X from the end (`right X` in LTR) | `dir-end(X)` | `calc(50% + var(--dir) * (50% - X))` | `ui/forms/_validation.scss`, `--control-select-bg-position` |
| the same from the start (`left X` in LTR), `transform-origin` | `dir-start(X)` | `calc(50% - var(--dir) * (50% - X))` | `bootstrap/forms/_floating-labels.scss` |

`dir-start()` and `dir-end()` with no argument give `0` and `100%` in LTR.

A rotation paired with a logical border must use the multiplier: the border flips on its own with `dir`, and a fixed angle then points the shape the wrong way.

**Leave alone:** rotations that look the same mirrored (`rotate(180deg)` toggles, the navbar toggler cross, spinners) and decorative gradients (`.bg-pattern-*`, vertical `180deg` overlays).

**Check:** open the component on a page with `dir="rtl"` (`preview/pages/layout-rtl.astro` sets it for a whole page) and compare it with the LTR page mirrored.

## 7. Docs markers

Snippets shown on documentation pages are pulled from the source with markers, so the docs cannot drift:

```scss
// scss-docs-start alert-variables
$alert-padding-y: … !default;
// scss-docs-end alert-variables
```

`docs/components/CodeDocs.astro` and `docs/lib/llms.ts` read these. When you rename or move a marked block, check who references the marker name before deleting it.

## 8. Unit tests (sass-true)

`core/scss/tests/*.test.scss` are real unit tests over mixins and functions, auto-discovered by `core/scss/tests/scss.test.mjs` and run through vitest:

```bash
pnpm --filter @tabler/core test:scss
pnpm --filter @tabler/core test        # js + scss
```

Add a test when you write a mixin whose output is easy to break silently — the `_cards.test.scss` case (a `0%` that must keep its unit or the whole `color-mix()` drops) is the model. Note that stylelint deliberately ignores `core/scss/tests/**`: autofix there would rewrite the assertions.

## 9. Gates

```bash
pnpm --filter @tabler/core lint:scss       # stylelint (twbs config; prettier owns formatting)
pnpm run lint:scss                         # + find-unused-sass-variables (`lint:scss:vars` in core)
pnpm run check:tokens             # shared/lib/tokens.ts must match the Sass maps
pnpm run check:design             # the token values in DESIGN.md must match the compiled css
pnpm run lint:prettier                     # formatting
pnpm run bundlewatch                       # size budgets (tabler.css 80 kB, tabler.min.css 75 kB)
```

- A new entry in `$theme-colors`, `$avatar-sizes` and friends must be regenerated into `shared/lib/tokens.ts` with `pnpm run generate:tokens` — the check gate fails otherwise.
- A changed colour, radius, spacing, type or shadow token must be regenerated into `DESIGN.md` with `pnpm run generate:design`.
- An unused Sass variable fails `lint:scss`; delete it or use it.
- Growth past a bundlewatch limit is a decision, not an accident: raise the number in `core/package.json` deliberately and say so in the PR.

## 10. Checklist

- [ ] Partial in the right directory and `@forward`ed from that directory's `_index.scss` barrel (or `_core.scss` / its bundle for a barrel-less path)
- [ ] Themeable values as custom properties in the component's token map, seeded from `!default` Sass variables
- [ ] Custom properties written bare; new foreign names added to `cssVarIgnore`
- [ ] Dark mode via `light-dark()` or all three dark selectors, behind `$enable-dark-mode`
- [ ] Selectors on user-written `data-bs-*` attributes also match `data-tblr-*`
- [ ] Logical properties, or the `--dir` helpers; no physical `left` / `right` for anything that mirrors
- [ ] No class, custom property, Sass variable or mixin parameter removed or renamed without an alias (`tabler-backward-compat`)
- [ ] sass-true test for a mixin that can break silently
- [ ] `lint:scss`, `check:tokens`, `lint:prettier`, `test:scss` clean
- [ ] `check:compat` clean after a core build, with no new line in `.build/compat-baseline.txt`
- [ ] Docs page and Class reference updated (`tabler-write-docs`, `tabler-class-reference`), `check:class-reference` clean, changeset written
