---
name: tabler-design
description: Lay out Tabler pages so they look like Tabler - which spacing step goes between which elements, which control, icon, avatar and card size to use, and how a page is composed. Use when building or changing any page or component with Tabler or @tabler/core, when a layout looks cramped, loose or uneven, and when choosing a margin, gap, padding, size or radius. Use it together with the `tabler` skill, which covers installation and component markup.
---

# Tabler design: spacing, sizes and page composition

Tabler is dense and regular. Everything sits on a 4px grid, a small set of steps is reused everywhere, and components bring their own padding. A page looks like Tabler when you pick classes that already carry the right distance, and looks wrong as soon as you invent one.

This skill is about distances and sizes. For the markup of a component read its docs page (`https://docs.tabler.io/llms.txt` lists them); the `tabler` skill explains how.

## Rules that always apply

1. **The parent sets the spacing.** Use `.row` with a gutter class, `.row-cards`, `.btn-list`, `.badge-list`, `.avatar-list`, `.chip-list` or `.space-y-*` on the parent. Do not put `me-*`, `ms-*` or `mb-*` on each sibling.
2. **Only steps of the scale.** `1` = 4px, `2` = 8px, `3` = 16px, `4` = 24px, `5` = 32px, `6` = 40px. No `style="margin: 10px"`, no custom spacing CSS, no arbitrary pixel values.
3. **Closer means related.** Pick the step by the relationship, from the table below. When two distances compete, the one inside a group is smaller than the one between groups.
4. **Do not pad what is already padded.** `.card-body`, `.card-header`, `.modal-body`, `.list-group-item`, table cells, `.page-header` and `.page-body` have their padding. Never add `p-*` to them to "give it more air".
5. **Cards go in `.row.row-cards`.** That class is the only thing that sets the distance between cards. No `mb-*` on a card, no `g-*` next to `row-cards`.
6. **No card inside a card body.** Split a card with `.card-header`, `.card-footer`, several `.card-body` or a `.list-group-flush` instead.
7. **One control size per row.** Default controls are 40px high. Do not mix `btn-sm` with a default input, or `btn-lg` with a default button, in the same line.
8. **Size by class, never by number.** `icon`, `avatar-sm`, `card-md`, `btn-sm`, `modal-lg`. No inline `width`, `height` or `font-size`.
9. **Do not set a radius.** Components carry the right one. Use a `rounded-*` utility only on your own elements, and keep it smaller than the radius of the surface around it.
10. **One container per region.** `.page-header` and `.page-body` each hold one `.container-xl`. Do not nest containers and do not add `py-*` to the page.

## Pick a step by relationship

| Relationship | Step | How to get it |
| --- | --- | --- |
| Label to its control | 8px | built into `.form-label` |
| Control to its hint | 4px | built into `.form-text` |
| Card title to its subtitle in a card header | none | stack `.card-title` and `.card-subtitle` in one `<div>` |
| Icon to the text next to it | 8px | built into `.btn`, `.dropdown-item`, `.nav-link`; `me-2` on the icon anywhere else |
| Buttons, badges or chips side by side | 8px | `.btn-list`, `.badge-list`, `.chip-list` |
| A control and the button that submits it | 8px | `.row.g-2` with `.col` and `.col-auto` |
| Fields next to each other in a form row | 16px | `.row.g-3` |
| Fields stacked in a form | 16px | `.mb-3` on each field wrapper |
| Blocks inside a card body | 16px | `.mb-3`, or `.space-y` on the body |
| Title of a card to the content below | 16px | built into `.card-title` |
| Cards in the page grid | 16px | `.row.row-cards` |
| Two sections inside one card | 24px | `.mt-4` on the `.card-title` that starts the second section |
| Page header to page body | 24px | built into `.page-body` |
| Form fields to the submit row | 32px | `.form-footer` |

Steps `5` and `6` are rare inside an app page. If you reach for `mb-5` between ordinary blocks, the grouping is wrong: move the blocks into separate cards.

## Pick a size

| Element | Default | Smaller | Larger |
| --- | --- | --- | --- |
| Button, input, select | 40px, no size class | 32px `btn-sm`, `form-control-sm`, `form-select-sm`: every control in a card header, a toolbar over a table, an action in a table row | 48px `btn-lg`, `form-control-lg`: one main action on an auth or onboarding screen |
| Icon | 20px `icon` | 16px `icon-sm`, or `icon-inline` inside a line of text | 40px `icon-md`, 56px `icon-lg`: empty states and feature tiles only |
| Avatar | 40px `avatar` | 32px `avatar-sm` in dense lists, 20px `avatar-xs` inline with text | 48px `avatar-lg`, 80px `avatar-xl` in a profile header |
| Card | `card`, 20px padding | `card-sm`, 16px: small repeated tiles | `card-md`: one focused card on a page (sign in, checkout). `card-lg`: a document (FAQ, licence, terms) |
| Modal | 540px | `modal-sm` 380px: a confirmation | `modal-lg` 720px, `modal-xl` 1140px: a form with columns, a table |
| Page width | `container-xl` | `container-tight` 512px: sign in and other auth pages. `container-narrow` 990px: a reading page | `container-fluid`: full-width tools |

An icon inside a control takes the size from the control. Do not add a size class to an icon in a button.

## Which reference to read

| Task | Read |
| --- | --- |
| Choosing a margin, gap or gutter; a layout that looks cramped or uneven | [references/spacing.md](references/spacing.md) |
| Choosing a control, icon, avatar, card or table size; making a view denser | [references/sizing-density.md](references/sizing-density.md) |
| Building a whole page: dashboard, list, settings form, detail page, sign in; choosing between a navbar and a sidebar; splitting a page into columns; a page header or a breadcrumb; an error page (404, 403, 500, maintenance) | [references/layout.md](references/layout.md) |
| Building a piece of a page: buttons, a card header or footer, a card variant, a table, a modal, a list, an empty state, a pagination, a progress bar, a badge, an alert, a toast, an offcanvas, tabs, a tooltip or popover, a loading state, a KPI card, a chart in a card, a datagrid of facts, a choice control in a form, steps or a timeline, an accordion, a chip or a quick filter, the format of a date, time, number or amount; choosing between two ways that both render | [references/patterns.md](references/patterns.md) |
| Reviewing markup you or another agent wrote | [references/anti-patterns.md](references/anti-patterns.md) |
| Needing the exact value of a size or spacing | [references/tokens.md](references/tokens.md) |

## Before you finish

- No `style` attribute sets a margin, padding, gap, width, height, font size or radius.
- Every group of buttons, badges, chips or avatars has its list wrapper.
- Every card is a direct child of a column in a `.row.row-cards`, or the only card in its container.
- No spacing utility above step `4` inside a card.
- Controls in one line share one size.
- The page has one `.container-xl` in the header and one in the body.
