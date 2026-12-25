---
name: tabler-core-scss
description: >-
  Write or change styles in `core/scss/` — the framework itself. Use whenever a
  component needs a new class, modifier, size or colour variant, when a Sass or
  CSS custom property is added or renamed, when dark mode or RTL behaviour is
  involved, and before touching `_variables.scss`, `_props.scss` or anything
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

Entry points: `tabler.scss` (which forwards `_core.scss`, then `_extends.scss` last), plus the standalone bundles `tabler-flags`, `tabler-fonts`, `tabler-marketing`, `tabler-payments`, `tabler-props`, `tabler-socials`, `tabler-themes`, `tabler-vendors`. A new partial is not compiled until it is `@forward`ed from `_core.scss` (or the bundle it belongs to).

`tabler.css` also ships cut in two: `tabler-core.scss` is `tabler.scss` with `$enable-plugins: false`, and `tabler-plugins.scss` forwards only the partials of the JavaScript plugins. The partial of a plugin (`ui/_datepicker.scss`, `ui/forms/_combobox.scss`) therefore keeps its rules inside `@if $enable-plugins { … }`, with the `@use` lines, the token maps and the mixins above it, and is forwarded from both `_core.scss` and `tabler-plugins.scss`. `tests/plugin-styles.test.mjs` fails when the two halves do not add up to `tabler.css`. A page loads `tabler-plugins.css` after `tabler-core.css`, so a plugin rule must not count on a later rule of `_core.scss` to override it.

The module graph uses `@use` / `@forward`: a partial starts with `@use '../config' as *`, which is the hub forwarding `settings`, `variables`, `variables-dark`, `maps`, `mixins` and `utilities`. Cross-module `@extend` rules must stay in `_extends.scss`, which loads last.

## 2. The component pattern

```scss
@use '../config' as *;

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

.badge {
  @include tokens($badge-tokens);
  display: inline-flex;
  padding: var(--badge-padding-y) var(--badge-padding-x);
  font-size: var(--badge-font-size);
  @include border-radius(var(--badge-border-radius));
}
```

- Every themeable value becomes a **custom property on the component's root rule**, seeded from a Sass variable (`$badge-font-size`). Declarations below read `var(--badge-*)`, never the Sass variable directly — that is what lets users retheme without recompiling.
- The custom properties of the root rule live in **one token map**, `$<component>-tokens`, written out with `tokens()`. `defaults()` merges what a user passes with `@use 'tabler' with ($badge-tokens: (--badge-font-size: 1rem))`; a `null` there removes the property. Small components with one or two custom properties may still declare them inline.
- **Only the root rule gets a map.** Put it directly above that rule. Modifiers and sub-elements set their custom properties inline.
- When a component has rules in both `bootstrap/` and `ui/` (or `layout/`), keep one map with all custom properties above the rule in `bootstrap/`, as in `bootstrap/_modal.scss`. The size and color classes come after it and still win.
- Do not set a custom property again on the same class in `ui/`: that rule comes later, so it would also beat the modifiers from `bootstrap/`, such as `.btn-link` and `.btn-sm`.
- Keep a map value bare (`$badge-font-size`). Wrap it in `#{…}` only for a function call that needs it (`#{color-transparent(…)}`). One entry per line, because `docs/lib/scss-docs.ts` reads the map line by line for the docs.
- A font size that went through `@include rfs($size, --x-font-size)` becomes `--x-font-size: #{rfs-token($size)}`: a map holds values, not media queries.
- When a modifier in the same file sets one of the keys, `custom-property-no-missing-var-function` reports the key. Wrap the map in a `stylelint-disable` / `stylelint-enable` pair, as in `ui/_badges.scss`.
- Moving existing custom properties into a map must not change the compiled CSS. Keep their order, build before and after and compare `dist/css`. Add the map to the list in `tests/token-maps.test.mjs` and in `docs/content/ui/getting-started/customize.mdx`.
- A value with no reason to be overridden can be a literal (`--badge-line-height: 1`).
- Modifiers set custom properties rather than redeclaring properties: `.badge-sm { --badge-font-size: … }`.
- Sass variables go to `_variables.scss` with `!default`, dark-mode counterparts to `_variables-dark.scss`.

## 3. Custom properties are authored bare

Write `--badge-bg`, not `--tblr-badge-bg`. The public `--tblr-` prefix is added at build time by the stylesheet pipeline, `.build/stylesheet-pipeline.ts` (a postcss pass).

The consequence to remember: **names owned by third-party libraries must not be prefixed.** `cssVarIgnore` lists them (`--bs-`, `--fc-`, `--gl-`, `--plyr-`, `--ts-`, …). Prefixing one detaches the theming with no error anywhere — the library keeps reading its own name and simply never sees the value. When a vendor override introduces a new foreign name, add it to `cssVarIgnore`; `core/scss/tests/css-var-prefix.test.mjs` snapshots every custom property of `tabler-vendors.scss`, so a missing entry shows up as a `--tblr-`-prefixed foreign name in the snapshot diff.

The snapshot moves in the other direction too. A vendor override that starts reading a Tabler name (`var(--success)`, `var(--form-valid-border-color)`) adds a correctly prefixed `--tblr-*` entry, and the test fails until the snapshot is refreshed. Read the diff: every new name is one Tabler owns → `pnpm --dir core exec vitest run --config vitest.scss.config.mjs -u` and commit the `.snap`; a name a library owns → `cssVarIgnore`, never `-u`.

Global properties (`--dir`, colours, fonts, spacing) live in `_props.scss`, which emits them on `:root, :host`.

## 4. Dark mode

- Colour pairs are expressed with `light-dark()` where possible (`_variables.scss`, `layout/_root.scss`), so one declaration covers both modes.
- What cannot be expressed that way goes to `_variables-dark.scss`, or to `layout/_dark.scss` for the visibility helpers.
- Dark mode is keyed on `.theme-dark`, `[data-bs-theme='dark']` and `[data-theme='dark']` — match all three when you add a selector, and keep the whole block behind `@if $enable-dark-mode`.

## 5. `data-tblr-*` in selectors

Since 1.5 every attribute a user writes works with `data-bs-*` and `data-tblr-*` alike (`tabler-core-js`, section 4). A selector on one of them (`[data-bs-target]`, `[data-bs-toggle='…']`, `[data-bs-map-action]`, `form[data-bs-validate]`) must match the alias too, or the JS works and the element is left unstyled.

- Write both in a selector list, or use `:is([data-bs-x], [data-tblr-x])` inside a compound selector.
- In a rule that uses `:has()`, do not end the selector with `:is()`: `has-selectors.test.mjs` treats that part as matching any element and fails. List both spellings instead.
- Attributes the JS writes (`data-bs-popper`, `data-bs-strength`) and the `<html>` settings (`data-bs-theme`, `-layout`, `-sidebar`, `-navbar-*`) stay `data-bs-*` only.

## 6. RTL

RTL stylesheets are generated by `rtlcss` in the stylesheet pipeline (`build-css.ts --rtl`), so **do not hand-write RTL overrides**. The goal is that `tabler.css` with `dir="rtl"` renders like `tabler.rtl.css`, because many users load only `tabler.css`. `--dir` is `1`, and `-1` under `[dir=rtl]` (`_props.scss`).

1. **Logical property first.** `margin-inline`, `padding-inline-start`, `inset-inline-end`, `border-start-start-radius`, `text-align: start`. Then rtlcss needs no help and nothing else is needed. The `border-*-radius` mixins already emit logical corners (`border-start-start-radius`), so use them instead of a four-value `border-radius`, and split a four-value `margin` into `margin-block` and `margin-inline`.
2. **No logical form → `--dir` multiplier + `/* rtl:ignore */`.** rtlcss negates `calc()` too, so without the comment the value flips twice in `tabler.rtl.css`. Put the comment on the line before the declaration. Inside a Sass map or variable, append `#{'/*rtl:ignore*/'}` to the value instead (`_utilities.scss`, `$form-floating-label-transform`).

Write the value with the helpers in `mixins/_functions.scss` (`dir-functions`), not a hand-written `calc()`:

| Value | Helper | Output | Example |
| --- | --- | --- | --- |
| `translateX` / `translate` X, `rotate` angle, `box-shadow` X offset | `dir-flip(X)` | `calc(var(--dir) * X)` | `ui/_steps.scss`, caret mixin, `layout/_navbar.scss` |
| `background-position` / `mask-position` X from the end (`right X` in LTR) | `dir-end(X)` | `calc(50% + var(--dir) * (50% - X))` | `ui/forms/_validation.scss`, `--control-select-bg-position` |
| the same from the start (`left X` in LTR), `transform-origin` | `dir-start(X)` | `calc(50% - var(--dir) * (50% - X))` | `bootstrap/forms/_floating-labels.scss` |

`dir-start()` and `dir-end()` with no argument give `0` and `100%` in LTR. Keep `/* rtl:ignore */` on the declaration: the helper returns a plain `calc()`, and rtlcss would negate it.

A rotation paired with a logical border must use the multiplier: the border flips on its own with `dir`, and a fixed angle then points the shape the wrong way.

**Leave alone:** rotations that look the same mirrored (`rotate(180deg)` toggles, the navbar toggler cross, spinners — mark a spinner `/* rtl:ignore */` so it keeps its spin direction) and decorative gradients (`.bg-pattern-*`, vertical `180deg` overlays).

**Check:** build with `--rtl` and run `diff dist/css/tabler.css dist/css/tabler.rtl.css`. A converted declaration must not show up in the diff, except for the stripped comment.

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

- [ ] Partial in the right directory and `@forward`ed from `_core.scss` or its bundle
- [ ] Themeable values as custom properties in the component's token map, seeded from `!default` Sass variables
- [ ] Custom properties written bare; new foreign names added to `cssVarIgnore`
- [ ] Dark mode via `light-dark()` or all three dark selectors, behind `$enable-dark-mode`
- [ ] Selectors on user-written `data-bs-*` attributes also match `data-tblr-*`
- [ ] Logical properties, or `--dir` + `/* rtl:ignore */`; no hand-written RTL
- [ ] No class, custom property, Sass variable or mixin parameter removed or renamed without an alias (`tabler-backward-compat`)
- [ ] sass-true test for a mixin that can break silently
- [ ] `lint:scss`, `check:tokens`, `lint:prettier`, `test:scss` clean
- [ ] `check:compat` clean after a core build, with no new line in `.build/compat-baseline.txt`
- [ ] Docs page and Class reference updated (`tabler-write-docs`, `tabler-class-reference`), `check:class-reference` clean, changeset written
