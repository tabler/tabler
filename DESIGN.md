---
# Generated from core/scss by .build/generate-design.ts - DO NOT EDIT.
# Regenerate with: pnpm run generate:design
version: alpha
name: Tabler
description: A dense, neutral admin interface with one accent color.
colors:
  white: "#fff"
  black: "#000"
  gray-50: oklch(98.51% 0 0deg)
  gray-100: oklch(97.02% 0 0deg)
  gray-200: oklch(92.19% 0 0deg)
  gray-300: oklch(86.99% 0 0deg)
  gray-400: oklch(71.55% 0 0deg)
  gray-500: oklch(55.55% 0 0deg)
  gray-600: oklch(43.86% 0 0deg)
  gray-700: oklch(37.15% 0 0deg)
  gray-800: oklch(26.86% 0 0deg)
  gray-900: oklch(20.46% 0 0deg)
  gray-950: oklch(14.48% 0 0deg)
  blue: oklch(54.6% 0.1724 254.2deg)
  azure: oklch(55.4% 0.1358 246.81deg)
  indigo: oklch(55.66% 0.2082 268.35deg)
  purple: oklch(57.83% 0.2186 319.15deg)
  pink: oklch(58% 0.201 5.25deg)
  red: oklch(57.5% 0.1941 25.59deg)
  orange: oklch(56.88% 0.1639 44.57deg)
  yellow: oklch(77.02% 0.1658 71.02deg)
  lime: oklch(54.12% 0.1497 131.53deg)
  green: oklch(53.46% 0.1665 145.43deg)
  teal: oklch(53.87% 0.1138 164.7deg)
  cyan: oklch(54.29% 0.0945 212.17deg)
  light:
    body-bg: "{colors.gray-50}"
    bg-surface: "{colors.white}"
    bg-surface-secondary: "{colors.gray-50}"
    bg-surface-inverted: "{colors.gray-900}"
    fill-primary: color-mix(in oklab, oklch(26.86% 0 0deg) 16%, transparent)
    fill-secondary: color-mix(in oklab, oklch(26.86% 0 0deg) 8%, transparent)
    fill-tertiary: color-mix(in oklab, oklch(26.86% 0 0deg) 4%, transparent)
    fill-quaternary: color-mix(in oklab, oklch(26.86% 0 0deg) 2%, transparent)
    body-color: "{colors.gray-800}"
    secondary-color: color-mix(in oklab, oklch(26.86% 0 0deg) 75%, transparent)
    secondary: "{colors.gray-500}"
    tertiary: color-mix(in oklab, oklch(43.86% 0 0deg) 20%, oklch(55.55% 0 0deg))
    text-inverted: "{colors.gray-100}"
    border-color: "{colors.gray-200}"
    primary: "{colors.blue}"
    success: "{colors.green}"
    warning: oklch(56% 0.15 71.02deg)
    danger: "{colors.red}"
    info: "{colors.azure}"
    hover-bg: color-mix(in oklab, oklch(26.86% 0 0deg) 4%, transparent)
    active-bg: color-mix(in oklab, oklch(54.6% 0.1724 254.2deg) 4%, transparent)
  dark:
    body-bg: "{colors.gray-900}"
    bg-surface: "{colors.gray-800}"
    bg-surface-secondary: "{colors.gray-900}"
    bg-surface-inverted: "{colors.gray-100}"
    fill-primary: color-mix(in oklab, oklch(92.19% 0 0deg) 16%, transparent)
    fill-secondary: color-mix(in oklab, oklch(92.19% 0 0deg) 8%, transparent)
    fill-tertiary: color-mix(in oklab, oklch(92.19% 0 0deg) 6%, transparent)
    fill-quaternary: color-mix(in oklab, oklch(92.19% 0 0deg) 2%, transparent)
    body-color: "{colors.gray-200}"
    secondary-color: color-mix(in oklab, oklch(92.19% 0 0deg) 75%, transparent)
    secondary: "{colors.gray-400}"
    tertiary: "{colors.gray-400}"
    text-inverted: "{colors.gray-800}"
    border-color: "{colors.gray-700}"
    primary: "{colors.blue}"
    success: "{colors.green}"
    warning: oklch(56% 0.15 71.02deg)
    danger: "{colors.red}"
    info: "{colors.azure}"
    hover-bg: color-mix(in oklab, oklch(92.19% 0 0deg) 6%, transparent)
    active-bg: color-mix(in oklab, oklch(54.6% 0.1724 254.2deg) 12%, transparent)
typography:
  body:
    fontFamily: system-ui, -apple-system, BlinkMacSystemFont, San Francisco, Segoe UI, Roboto, Helvetica Neue, sans-serif
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.4286
  h1:
    fontFamily: system-ui, -apple-system, BlinkMacSystemFont, San Francisco, Segoe UI, Roboto, Helvetica Neue, sans-serif
    fontSize: 1.5rem
    fontWeight: 600
    lineHeight: 2rem
  h2:
    fontFamily: system-ui, -apple-system, BlinkMacSystemFont, San Francisco, Segoe UI, Roboto, Helvetica Neue, sans-serif
    fontSize: 1.25rem
    fontWeight: 600
    lineHeight: 1.75rem
  h3:
    fontFamily: system-ui, -apple-system, BlinkMacSystemFont, San Francisco, Segoe UI, Roboto, Helvetica Neue, sans-serif
    fontSize: 1rem
    fontWeight: 600
    lineHeight: 1.5rem
  h4:
    fontFamily: system-ui, -apple-system, BlinkMacSystemFont, San Francisco, Segoe UI, Roboto, Helvetica Neue, sans-serif
    fontSize: 0.875rem
    fontWeight: 600
    lineHeight: 1.25rem
  h5:
    fontFamily: system-ui, -apple-system, BlinkMacSystemFont, San Francisco, Segoe UI, Roboto, Helvetica Neue, sans-serif
    fontSize: 0.75rem
    fontWeight: 600
    lineHeight: 1rem
  h6:
    fontFamily: system-ui, -apple-system, BlinkMacSystemFont, San Francisco, Segoe UI, Roboto, Helvetica Neue, sans-serif
    fontSize: 0.625rem
    fontWeight: 600
    lineHeight: 1rem
rounded:
  xs: 4px
  sm: 6px
  md: 8px
  lg: 12px
  xl: 16px
  xxl: 32px
  pill: 9999px
spacing:
  "1": 0.25rem
  "2": 0.5rem
  "3": 1rem
  "4": 1.5rem
  "5": 2rem
  "6": 2.5rem
motion:
  control:
    duration: 150ms
    timingFunction: ease-in-out
shadows:
  shadow-card: var(--tblr-box-shadow-xs)
  shadow-dropdown: var(--tblr-shadow-overlay)
  shadow-input: var(--tblr-box-shadow-xs)
  shadow-card-hover: var(--tblr-box-shadow-md)
  shadow-border: "0 0 0 1px light-dark(color-mix(in oklab, var(--tblr-shadow-color) 10%, transparent), color-mix(in oklab, #fff 12%, transparent))"
deprecated:
  muted: secondary
---

# Tabler design system

## Overview

Tabler is an admin interface: dense, neutral and regular. Surfaces are gray on white, one accent color carries meaning, and everything sits on a 4px grid.

The values above are generated from `core/scss`, which is the source of truth. To change or add a token, edit the Sass, then run `pnpm run generate:design`. `pnpm run lint` fails when the two differ.

In CSS a token is a custom property with the `--tblr-` prefix: `body-bg` is `--tblr-body-bg`. In `core/scss` it is written without the prefix, which the build adds.

Rules for spacing, sizes and page composition are in the `tabler-design` skill: `@docs/lib/agent-skills/tabler-design/SKILL.md`.

## Colors

Grays and the twelve palette colors are primitives: they say nothing about the job. Use a role wherever one fits. Dark mode is the same roles with other values, through `light-dark()`, so a component never needs its own dark override for a color.

### Surfaces

- **body-bg**: The page background.
  - Use: Behind everything, set once on the body.
- **bg-surface**: The raised surface that holds content.
  - Use: Cards, menus, dialogs.
- **bg-surface-secondary**: A sunken area.
  - Use: Disabled controls, areas set back from a card.
- **bg-surface-inverted**: The opposite of the page: dark in light mode, light in dark mode.
  - Use: Tooltips, with `text-inverted` for the text on it.

### Fills

A fill is the text color over a transparent background, so it shows on any surface. From the strongest to the faintest:

- **fill-primary**: A strong neutral shape.
  - Use: The track of a range input.
- **fill-secondary**: The empty part of a control.
  - Use: Progress tracks, the active item of a segmented control.
- **fill-tertiary**: A small neutral element.
  - Use: Neutral badges, chat bubbles, list group headers.
- **fill-quaternary**: A part of a surface set apart from the rest.
  - Use: Card headers and footers, table headers and stripes, input group add-ons.

### Text

- **body-color**: Text people read.
  - Use: Paragraphs, table values, labels.
- **secondary-color**: Supporting text.
  - Use: Descriptions, metadata, timestamps, and the icons next to them. The class is `fg-secondary`.
  - Avoid: `fg-muted`. It is the old name for the same color, use `fg-secondary`.
- **secondary**: The neutral theme color.
  - Use: Neutral badges and lines, the text of a disabled field.
  - Avoid: As a text color. It drops below 4.5:1 on a hovered row, use `secondary-color`.
- **tertiary**: Hints inside a control.
  - Use: Placeholders, icons in a menu item.
- **text-inverted**: Text on `bg-surface-inverted`.
  - Use: Tooltip text.

`secondary-color` has 6.7:1 contrast on `bg-surface`, 6.5:1 on `body-bg` and 6.4:1 on a hovered row of a card in light mode. `secondary` has 4.7:1, 4.5:1 and 4.4:1 in the same places, and body text needs 4.5:1.

### Borders

- **border-color**: Every border and divider.
  - Use: Controls, dividers, table lines.

### Accent and status

- **primary**: The one accent color.
  - Use: The main action, links, the active item.
- **success**: A good result.
  - Use: Completed, paid, a change for the better.
  - Avoid: `fg-green` or `theme-green theme-subtle` for a status. A palette name does not say what it means, use `fg-success` or `theme-success theme-subtle`.
- **warning**: Something that needs attention soon.
  - Use: Expiring, close to a limit.
  - Avoid: `fg-yellow` or `theme-yellow theme-subtle` for a status. Yellow is a category color and is too light to read as text, use `fg-warning` or `theme-warning theme-subtle`.
- **danger**: A failure or a destructive action.
  - Use: Errors, overdue, delete.
  - Avoid: `fg-red` or `theme-red theme-subtle` for a status. Red can also be a category, so it does not say that something failed, use `fg-danger` or `theme-danger theme-subtle`.
- **info**: A neutral notice.
  - Use: In progress, a message with no action.
  - Avoid: `fg-blue` or `theme-azure theme-subtle` for a status. Blue is also the accent color, so it reads as a link or an active item, use `fg-info` or `theme-info theme-subtle`.

Palette names are for categories, where the color only tells one group from another.

### States

- **hover-bg**: The background of a hovered item.
  - Use: Table rows, list items, menu items.
- **active-bg**: The background of a selected item.
  - Use: The selected row, the current menu item.

## Typography

Body text is 14px on a 20px line. Headings `h1` to `h6` run from 24px to 10px, semibold, with line heights on the 4px grid. The tag gives the outline level.

## Layout

Six spacing steps, 4px to 40px. The parent sets the distance between its children. The table of which step goes between which elements is in the `tabler-design` skill.

## Elevation & Depth

A border separates a card from the page; the shadow only supports it. Larger shadows mean that something floats.

- **shadow-card**: The shadow of a surface at rest.
  - Use: Cards.
- **shadow-dropdown**: The shadow of a layer above the page.
  - Use: Menus and other floating layers.
- **shadow-input**: The shadow of a control at rest.
  - Use: Buttons, inputs, selects.
- **shadow-card-hover**: The shadow of a card that is a link, under the pointer.
  - Use: Linked cards on hover.
- **shadow-border**: A hairline drawn as a shadow, so it takes no space.
  - Use: The edge of flags, payment logos and map controls.

The steps from `box-shadow-xs` to `box-shadow-2xl` are primitives. Use a role wherever one fits.

## Shapes

Components set their own radius. An element inside a rounded surface has a smaller radius than the surface.

- **border-radius-xs**: The smallest parts.
  - Use: Badges, `kbd`, checkboxes.
- **border-radius-sm**: Small controls.
  - Use: `btn-sm`, `form-control-sm`, menu items.
- **border-radius**: The base radius.
  - Use: Tooltips, toasts, alerts. Buttons and inputs multiply it: 10px, 14px for `-lg`, 18px for `btn-xl`.
- **border-radius-lg**: Surfaces that hold other elements.
  - Use: Cards, dialogs, menus, popovers.
- **border-radius-xl**: The parts of a control that slides or fills up.
  - Use: Switches, range tracks and thumbs, strength meters. Also the alert dialog.
- **border-radius-pill**: Fully round ends.
  - Use: Avatars, dots, round icon buttons, `btn-pill`, `badge-pill`.

## Motion

Controls change state in 150ms with `ease-in-out`.

## Components

The reusable components are the files in one folder:

- `shared/ui`

Each has a `<name>.meta.ts` file next to it that says when not to use it, its limits and a call to copy. Read it before using the component, and use the component instead of writing its classes by hand. Everything else in `shared/components` and `preview/pages` is product code.

These files in the folder are not part of the system and have no metadata:

- `StatusDot`: the `.status` component is going away.
- `Tag`, `TagList`: `Chip` replaces them.
- `Spinner`: nothing uses it.
- `DocsLink`: a link from a demo page to its docs page, not an interface element.

### What a caller may add

A component owns its look. A caller only places it, so these are the only classes and styles it adds:

- Classes: `m-*`, `mt-*`, `mb-*`, `ms-*`, `me-*`, `mx-*`, `my-*`, `w-*`, `mw-100`, `d-*`, `flex-*`, `align-self-*`, `align-items-*`, `justify-content-*`, `gap-*`, `order-*`, `col`, `col-*`, `g-col-*`, `g-row-*`, `bento-wide`, `bento-tall`, `bento-large`, `bento-full`, `float-*`, `position-*`, `sticky-*`, `top-*`, `bottom-*`, `start-*`, `end-*`
- Styles: `--tblr-*`

Everything else is a prop. A component that has to take more lists it in `allowedClasses` or `allowedStyles` in its metadata.

### Where this is checked

`pnpm run check:design-rules` checks every call and every hand-written class in these folders:

- `preview/pages`
- `shared/components`
- `shared/layouts`

These custom properties belong to one component, so they are not tokens. Markup that draws part of that component can read them:

- Component properties: `navbar-logo-color`

Brand logos keep the colors of the brand, so raw colors are not checked in:

- `shared/components/marketing/brands`

One element can be excused from one rule, with a comment right above it that names the rule and the reason:

```astro
{/* design-rules-allow too-many: refusing cookies has to be as easy as accepting them */}
<Button text="Essential Cookies Only" color="primary" />
```

It is for a case where the rule is wrong, not for a fix that takes longer. A maintainer approves each one. The check fails on a comment without a reason, and on one that no longer excuses anything.

## Deprecated names

`muted` is the old name of `secondary`. The classes, `--tblr-muted` and `$muted` still work until 2.0. Do not use them in new code.

## Values outside the system

Social and payment brand colors, `.card-gradient-*`, illustration palettes, and the sample colors in the color picker, confetti and theme docs are content. They keep their raw values.
