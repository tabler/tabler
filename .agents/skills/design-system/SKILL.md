---
name: design-system
description: >-
  Tabler's visual system for people who work on the framework — which token
  fits which job, the recipes for states, surfaces, motion and icons, the
  known deviations with their decisions, and 24 do/don't rules with markup
  examples. Use whenever a change adds or alters something visible:
  a new component or variant in `core/scss/ui/` or `shared/ui/`, a demo page
  or docs example, a colour or size token, dark-mode styling. Also the
  checklist behind the `design-reviewer` agent. Not for the SCSS module
  mechanics (that is `tabler-core-scss`) or page structure (`tabler-demo-pages`).
---

# Tabler visual system

This skill holds the rules and the decisions. It does not hold the values: a copied number goes stale the day somebody changes the Sass.

| You need | Read |
| --- | --- |
| A colour, font size, radius, shadow or spacing step, and the job of each role | `DESIGN.md` (generated from `core/scss`, checked by `pnpm run check:design`) |
| A control height, padding, icon, avatar, card, dialog or container size | `docs/lib/agent-skills/tabler-design/references/tokens.md` (generated, checked by `pnpm run check:agent-skills`) |
| Any other value of one component | the variables at the top of its file in `core/scss/ui/` or `core/scss/bootstrap/` |
| When not to use a component, and its limits | `shared/ui/<name>.meta.ts` |
| Which spacing step goes between which elements | `docs/lib/agent-skills/tabler-design/SKILL.md` |

When this file and one of those sources disagree, the source wins and this file needs a fix — say so in the report. Do not add a pixel, rem or colour value here that one of them already has.

Use it in two ways:

- **Building** (a new component, variant, page or docs example): pick every value from the sources above. Do not invent one. If the scale has no fitting step, that is a design decision for the user, not a new literal.
- **Reviewing** (the `design-reviewer` agent, or a PR review): check the change against sections 2–8, then against [rules-of-thumb.md](rules-of-thumb.md), then check whether it touches a known deviation from section 9 (and whether it moves toward the recorded decision).

The custom-property pattern itself (tokens on the root rule, the build-time `--tblr-` prefix) is in the `tabler-core-scss` skill.

---

## 1. Character

Five sentences that describe the look. Everything in later sections derives from them.

1. **Compact and dense.** Tabler is an admin UI, not a marketing site.
2. **Neutral surfaces, one accent.** The UI is gray on white. The primary blue appears only
   where it carries meaning: links, the active item, the primary action, focus.
3. **Edges come from borders, not shadows.** A 1px translucent border plus a barely visible
   `xs` shadow separates a card from the page. Big shadows are reserved for things that
   float (menus, popovers, dialogs).
4. **Everything sits on a 4px grid.** Spacing, line heights, control heights and icon sizes
   are all multiples of 4px.
5. **Dark mode is the same design with the tokens flipped.** Every colour is a
   `light-dark()` pair on `:root`; components never know which mode they are in.

---

## 2. Colour

- Components read roles: `--body-color`, `--secondary-color`, `--bg-surface*`, `--fill-*`, `--border-*`,
  `--hover-bg`, `--active-bg`. They never read a gray directly, except in the token definitions themselves.
- No new colour literal outside `_colors.scss` / `_theme.scss`. `DESIGN.md` lists the exceptions
  under "Values outside the system", such as the `--card-gradient-*` palettes: they are artwork,
  nobody rethemes them.
- Secondary text and its icons are `--secondary-color`, in a component and through `.fg-secondary`. `--secondary` is the
  neutral theme colour, for badges and lines: as text it drops below 4.5:1 on a hovered row.
- Colour carries meaning. A coloured badge, dot or text says success/warning/danger; colour is
  not used to decorate. Categorical colour (mail labels, calendar categories, tags) is the one
  exception: every item in the set gets a colour, as a dot or a soft `.theme-subtle` badge, never solid,
  and the state colours are then not reused for categories.
- A colour variant is `.theme-{color}`, with `.theme-subtle` for the soft version. The `-lt` tints are
  on their way out of 2.0: do not use them in new code. There is no `--X-rgb`; for a transparent colour
  use `color-mix(in oklab, var(--X) 20%, transparent)`.
- A palette colour as text on a surface uses its text shade (`--X-text`), not the colour itself.
- Links have no underline at rest and get one on hover.
- Social brand colours are never used for UI chrome.

---

## 3. Typography

- The system font stack; no web font. The root font size is not set, so `rem` follows the
  user's browser setting (WCAG 1.4.4).
- Sizes come from the heading scale. Content text is the body size; long-form prose in
  `.markdown` is the one exception, at the `h3` size.
- A component that sets a font size also sets the line height that belongs to it
  (`$h5-font-size` with `$h5-line-height`). An inherited ratio lands off the 4px grid.
- Letter spacing is 0. Tracked text comes only from the `subheader()` mixin and the few
  components that repeat its value.

### Where each weight is used

- **400** body text, lead (lead is body-size in the secondary colour, not larger).
- **500** buttons, form labels, badges, `kbd`, card titles, dialog and drawer titles, ribbons,
  the chat bubble author, and the active item of a vertical nav, list or step (the active colour
  already carries the state).
- **600** headings, `strong`, navbar brand, alert links.
- **300** display headings only. 700 is not used.

### Roles of text

| Element | Size | Colour |
| --- | --- | --- |
| Page title | h2 | inherits the text colour |
| Card, dialog and drawer title | h3 | heading colour |
| Card subtitle, form label, `legend.form-label` | h4 | secondary for the subtitle, body for a label |
| Form hint and feedback, tooltip, popover body | the small size | secondary, or the state colour |
| Badge, `code` | relative to the parent | |

---

## 4. Spacing and sizing

- Distances between elements come from the spacing scale. It skips 12px: that value exists only
  as component padding, never as a utility.
- Two "default spacer" tokens exist and disagree: Sass `$spacer` and CSS `--spacer` (deviation #2).
  Write `--spacer-2` or `--spacer-3`, never the unnumbered one.
- Buttons, inputs and selects share one height ladder, and so does everything that sits in a row
  with them: the segmented control, OTP slots, avatars. Two elements with the same size suffix have
  the same height. The height is the line height plus twice the vertical padding plus the border, so
  a new control reuses `$input-btn-*` instead of its own numbers.
- A list or a table inside a card is `card-list-group` / `card-table`. They bring their own borders and
  padding; never put a bare `list-group-flush` in `card-body p-0`.
- A close button has a touch target of at least 24 × 24px.

---

## 5. Shape

### Radius

`DESIGN.md`, section Shapes, says which step belongs to which element. The order is: small parts
(`xs`), small controls and menu items (`sm`), the base step for tooltips, toasts and alerts, `lg` for
surfaces that hold other elements. Buttons and inputs have their own radius per size, a multiple of the
base step: read `$input-btn-border-radius*`, do not pick a step for them. Avatars and dots are `pill`.

An element inside a rounded surface has a smaller radius than the surface (rule 8).

### Borders

- Components write `var(--border-width)`, not `1px`. The wide step marks something: the active item of a
  bordered nav, steps, a dialog or card status bar, a blockquote rule.
- `--border-color-translucent` for cards, tables, menus and alerts (blends on any background);
  `--border-color` for navbars, dialog headers, list groups and tabs.
- Hover on a control raises the border to `--border-active-color`.

### Shadows

- Use the roles: `--shadow-card`, `--shadow-input`, `--shadow-dropdown`, `--shadow-card-hover`,
  `--shadow-border`. The `--box-shadow-*` steps are primitives.
- A flat surface gets the `xs` shadow through its role. A menu, date picker or colour picker gets
  `--shadow-dropdown`. A dialog gets `$dialog-box-shadow`.
- Every shadow goes through `shadow-color()`, so one token sets the colour and the strength.
- One edge per surface: a border or a shadow ring, never both. Popovers and drawers have a border, so they take
  the shadow of a menu and of a dialog without the ring.
- A borderless floating surface needs the dark-mode ring (`$box-shadow-ring-dark`), or its edge is lost.

---

## 6. Interaction states

Every interactive component expresses the same states with the same tokens:

| State | Recipe |
| --- | --- |
| Hover (list, menu, table row, pagination) | background `var(--hover-bg)` |
| Hover (button, input) | border to `--border-active-color` |
| Active / selected | background `var(--active-bg)`, text `--primary-text` |
| Focus | `@include focus-ring()` from `mixins/_mixins.scss`: an outline, not a shadow. Pass `true` when the element has its own border, to set the ring off from it. Add `focus-ring-transition()` for the fade |
| Disabled | text `--disabled-color`, background `--disabled-bg`; a button, a check and its label dim to `--control-disabled-opacity` (0.5); the close button and the carousel controls, already faded at rest, to 0.25 |

- The `.btn` default is a surface with a gray border and the control shadow; `btn-primary` is
  the only filled button on a normal screen. A quiet icon button is `btn btn-action`.
- A coloured button is `btn btn-X`, or a variant plus a theme: `btn btn-outline theme-X`, `btn btn-text theme-X`.
  Never the secondary colour (AGENTS.md).
- Nav variants: `pills` (active = `--active-bg` + primary text), `bordered` and `underline` (a wide
  line under the active link), `tabs` (border, open at the bottom), `segmented` (active = `--fill-secondary`).
- A checked select-group item is `--active-bg`.
- Pagination is the one place where a filled primary background marks the selected item.

---

## 7. Motion

- A control changes state with `$control-transition-duration` and `$control-transition-timing`.
- Something that opens (menu, dialog, drawer, toast) has its own `*-duration` variable. Keep it under
  0.35s, and reuse the easing of the closest existing overlay.
- `$transition-time` is for a reveal: actions that appear on hover, a toggle icon that swaps its face.
  It is an opacity or transform fade, not a colour change on hover.
- Go through the `transition()` mixin, so `$enable-transitions` and reduced motion work.
- `prefers-reduced-motion`: a decorative loop is added to the list in `layout/_accessibility.scss` and
  stops. A loader or an indeterminate bar keeps moving, slower, so the state is still visible.

---

## 8. Icons

- Tabler Icons, outline. The stroke follows the size: 1.5 up to 24px, 1 from 40px (`icon-md`, `icon-lg`).
- Inside a control the icon takes the size and the colour of the control. Do not add a size class.
- A stand-alone icon is `--icon-color`. A menu item icon is `--tertiary`.
- Nav-link icons are a faded version of the link colour, stronger on hover.
- The filled variant comes only from `.icon-filled`.
- A toggle's two faces are `.switch-icon-a` (rest, inherits or `--secondary-color`) and `.switch-icon-b`
  (on, a state colour — `SwitchIcon` takes it as `activeColor`).

---

## 9. Known deviations and their decisions

Places where the code contradicts its own rules, and what the maintainer decided (2026-09-08). Until a row's fix has landed, a review that touches it reports "known deviation #n (decision: …)", not a new finding, and says whether the change moves toward or away from the decision. When a fix lands, delete the row. The numbers are never reused, so gaps are normal. Every "fix in 2.0" that changes the value behind an existing class is a value remap under the 2.0 policy: it needs an entry in `BOOTSTRAP-V6-MIGRATION.md` section 5 and an upgrade-guide line.

| # | Finding | Where | Decision | Status |
| --- | --- | --- | --- | --- |
| 1 | `$min-contrast-ratio: 2` picks the auto foreground, so white on a light palette colour can fail WCAG 4.5:1. | `_config.scss` | **Keep for now.** Was to be decided with the high-contrast theme, PR #2895, which was closed. | open, needs a new decision |
| 2 | Sass `$spacer` is step 3 but CSS `--spacer` is step 2. Headings use the CSS one, the popover header the Sass one. | `_config.scss`, `layout/_root.scss` | **Fix in 2.0.** `--spacer` becomes equal to `$spacer`; headings get an explicit `--spacer-2`. Remap of the shipped `--tblr-spacer`: section 5 entry + upgrade guide. | planned 2.0 |
| 7 | The `$menu-dark-*` Sass variables are not `light-dark()` pairs. | `bootstrap/_menu.scss` | **Fix in 2.0.** The `$menu-dark-*` Sass variables go; `.menu-dark` keeps emitting through the menu tokens. | planned 2.0 |
| 8 | Tooltip, popover, dialog and toast widths are in pixels. | `bootstrap/_tooltip.scss`, `_popover.scss`, `_dialog.scss`, `_toasts.scss` | **Fix in 2.0.** Move to `rem`, so overlays scale with the user's font size. Section 5 entry. | planned 2.0 |
| 13 | Demo pages nest example cards inside a section card (`SectionCard` > `SectionCardBody` > `Card`), and `cards.astro` documents "Cards inside card"; rule 12 forbids a card in a card body. | `preview/pages/cards.astro` and every `SectionCard` page | **Intended.** The demo section wrapper is exempt from rule 12: it frames the examples, it is not product markup. The "cards inside card" demo stays. | closed, exception |
| 15 | Brand colour as UI chrome: the sponsor heart is pink. | `shared/components/**` | **Intended, for the brand only.** Everything else obeys rule 21. A toggle's on-state (`.switch-icon-b`) is a separate, allowed pattern: it carries a state colour, not decoration. | closed, exception |
| 16 | Scroll containers carry an inline height. | `shared/components/cards/ActivityCard.astro`, `UsersListHeaders.astro`, `navbar/NavbarSideApps.astro` | **Intended.** A scroll container's height is a per-instance layout choice, not a scale value, so it stays inline. Rule 18 records the exception. | closed, exception |

---

## 10. What a review checks (summary)

1. Colours, radii, shadows, spacing and font sizes come from `DESIGN.md` and `tokens.md`. No new literal.
2. A component declares its tokens on its root rule, through its `$<component>-tokens`
   map and the `tokens()` mixin, and reads them below; modifiers change tokens, not properties
   (the mechanics are in `tabler-core-scss`).
3. Every new colour token is a `light-dark()` pair on `:root` in `layout/_root.scss`.
4. Controls take their height, padding and radius from `$input-btn-*`; only the primary action is filled.
5. Hover, active, focus and disabled use the recipes in section 6, nothing bespoke.
6. Flat surface: translucent border + card shadow. Floating surface: the shadow of the closest existing overlay.
7. Everything on the 4px grid, line heights included; text from the heading scale.
8. Colour means state. Decorative colour lives only in explicitly decorative components
   (card gradients, illustrations).
9. Icons: outline, inherit size and colour in controls, `--icon-color` elsewhere.
10. Motion: control changes use the control duration, and every decorative animation has a
    reduced-motion fallback.

The long form of these, with examples, is [rules-of-thumb.md](rules-of-thumb.md).
