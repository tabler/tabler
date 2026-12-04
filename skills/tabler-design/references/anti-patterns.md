# Anti-patterns

The habits below produce markup that works but does not look like Tabler. Check your output against the list before you hand it over. Each entry says what to look for and what to write instead.

## Spacing

| Look for | Why it is wrong | Write instead |
| --- | --- | --- |
| `me-*` or `ms-*` on a `.btn`, `.badge`, `.tag` or `.avatar` that has siblings | the margin stays when the item wraps or is last | wrap the group in `.btn-list`, `.badge-list`, `.tag-list` or `.avatar-list` |
| `mb-*` on a `.card` | cards get their distance from the grid | `.row.row-cards` with one card per column |
| `g-*` or `gy-*` together with `row-cards` | two classes fight over the same gutter | `row-cards` alone |
| `p-*` on `.card-body`, `.card-header`, `.modal-body`, `.list-group-item` | the component already has its padding | remove it; pick `card-sm`, `card-md` or `card-lg` for a different card padding |
| `mb-5`, `mt-5`, `my-5`, `py-5` inside `.page-body` | steps above `4` separate regions, not blocks | `mb-3` between blocks, `mt-4` on a `.card-title` for a new section |
| `mb-*` on a `.card-title`, or `mt-*` on the element after it | the title has 16px below it | remove it |
| `mb-0` or `mb-1` on a `.form-label` above a control, or a group label written as a bare `<legend>`, `<div>` or `<p>` | the label sticks to its control, or sits at a different distance than the other labels of the form | a plain `.form-label`; for a group, `<fieldset class="mb-3">` with `<legend class="form-label">` |
| `mb-0` on the last element of a `.card-body` | the last child loses its margin automatically | remove it |
| `<br>` or an empty `<div>` used as a spacer | not on the scale | a spacing class on the parent |
| `hr` between sections of a form or card | sections are separated by space and a title | `.card-title.mt-4`, or a separate `.card-body` |
| `style="margin…"`, `style="padding…"`, `style="gap…"` | off the scale | a utility with a step from `1` to `6` |
| `mt-*` on one element and `mb-*` on the one above it | double spacing that is hard to reason about | bottom margins only, or a gap on the parent |

## Sizes

| Look for | Why it is wrong | Write instead |
| --- | --- | --- |
| `btn-sm` or `btn-lg` next to a default control | controls in one row must share a height | the same size on every control of the row |
| `btn-lg` on a page action | large buttons are for auth and marketing screens | a default `btn` |
| `btn-sm` everywhere "to look compact" | the default is already dense | default buttons; small ones only in table toolbars and rows |
| a default `btn` as the action of a table row | every row grows by 20px | `btn btn-sm`; one `btn-action` with a menu for several actions |
| a default-size button, select or input in a `.card-header` | it competes with the page action | `btn-sm`, `form-select-sm`, `form-control-sm` |
| `.h3` for the value of a stat card | the number is the content of the card | `.h1.mb-0`; `.h3` only in a `card-sm` tile with an icon |
| `width`, `height` or `font-size` on an `<svg class="icon">` | icon sizes are classes | `icon`, `icon-sm`, `icon-md`, `icon-lg` |
| a size class on an icon inside a `.btn` | the button sizes its icon | plain `class="icon"` |
| `style="width: …"` on a column, card or input | widths come from the grid | `col-*`, `w-auto`, `w-100`, a container variant |
| `card-md` or `card-lg` on dashboard cards | they are for one focused card or a document | the default `card` |
| `fs-*`, `small` or `<small>` to fit more content | text size is not a density tool | `table-sm`, fewer columns, `text-truncate` |
| `rounded-*` on a `.card`, `.btn`, `.form-control`, `.modal-content` | the component sets its radius | remove it |
| `rounded-pill` on a button | pills are for badges | a default `btn` |
| `shadow`, `shadow-lg` on a card in the grid | cards are separated by a border | remove it; shadows are for elements that float above the page |

## Composition

| Look for | Why it is wrong | Write instead |
| --- | --- | --- |
| `.card` inside `.card-body` | nested borders and double padding | `.card-header`, several `.card-body`, `.list-group-flush`, or two cards in the grid |
| `.container` or `.container-xl` inside `.page-body > .container-xl` | the second container adds padding and narrows the content | one container per region |
| `py-*` or `my-*` on `.page`, `.page-wrapper`, `.page-header`, `.page-body` | the page classes set these distances | remove it |
| a `.table` inside `.card-body` | the table gets double padding and does not reach the card edge | `.table.card-table` in `.table-responsive`, directly in `.card` |
| a title written as `<h3 class="mb-3">` at the top of a card | card titles have their own class and spacing | `.card-header > .card-title`, or `.card-title` first in the body |
| an empty `.badge.bg-*` used as a status dot | a badge is a label, and it has the wrong size for a dot | `badge bg-*-lt` with the text, or `.status-dot` |
| a badge for the change next to a KPI value | it reads as a second value | coloured text with an icon: `text-green d-inline-flex align-items-center lh-1` |
| a bare `<h2>` or `.subheader` between groups of cards | no shared spacing or size | `h2.page-section-title` in a `col-12` of the same `.row-cards` |
| `btn-link` for Cancel in a modal footer, or Cancel at the start with `me-auto` | three footers in one project | plain `btn` Cancel, then the primary button, both at the end |
| a menu where only some items have an icon | the labels no longer line up | icons on every item of the menu, or on none |
| `nav-tabs` in a card header to switch a period | tabs announce different content | `nav-segmented nav-sm` in `.card-actions` |
| `me-1` on an icon in front of text | half the distance a button uses | `me-2` |
| page actions inside the first card | they belong to the page | `.col-auto.ms-auto > .btn-list` in the page header |
| two or more `btn-primary` in one header or footer | one main action per group | one `btn-primary`, the rest plain `btn` |
| `d-flex justify-content-between` to build a header row | repeats what the header row pattern does | `.row.g-2.align-items-center` with `.col` and `.col-auto.ms-auto` |
| columns without a breakpoint (`col-4`, `col-3`) for cards | the cards stay narrow on phones | `col-sm-6 col-lg-3`, `col-md-6 col-lg-4`, `col-lg-6` |
| every card a different column width | the page loses its rhythm | one column pattern per row |
| a custom CSS class for spacing or sizing (`.my-card { padding: 24px }`) | bypasses the scale | utilities and component variants; a custom property when a component offers one |

## When the design really needs something else

If a distance or size is not reachable with the classes above, do not invent a pixel value. In this order:

1. Use the nearest step of the scale.
2. Look for a custom property on the component in its docs page and set that, with a value from the scale.
3. Tell the user which value was asked for and which step you used instead.
