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
| two copies of the page action, a full one from `sm` and an icon-only one for phones | duplicated markup, and a screen reader meets the action twice | one button with an icon and a text |
| an avatar in its own table column | 24px to the name, and an empty column header | one cell: `d-flex align-items-center`, avatar with `me-2` |
| a row name in the link colour | every row shouts | `class="text-reset"` on the link |
| `form-check-inline` for a group of long or many options | the options wrap unevenly | stacked checks |
| a submit button with `w-100` at the end of a `.modal-body`, and no footer | the modal has no Cancel and no fixed place for actions | `.modal-footer` with Cancel and the primary button |
| `mb-4` between the fields of a modal | a modal has the same field rhythm as a card | `mb-3` |
| a `modal-dialog` without `modal-dialog-centered` | modals open at two heights in one project | add `modal-dialog-centered` |
| a headerless modal without a `.btn-close` | no visible way out besides the buttons | `.btn-close` as the first element of `.modal-content` |
| a form in a modal split over several `.modal-body` | the line cuts one form in two | one `.modal-body` |
| `.row` with `mb-3` on every field in it | 16px too much under the last row | `.row.g-3`, fields without a margin |
| a `.table` in a card without `card-table` | the first column starts 8px before the card title | `table card-table table-vcenter` |
| a visible "Actions" header over the buttons of a row | a label for something that needs none | `th.w-1` with the label in a `visually-hidden` span |
| `text-end` on the cells of a numeric column but not on its header | the header stands at the other end of the column | `text-end` on the `th` too |
| a date, document number or amount that breaks in two lines | it no longer reads as one value | `text-nowrap` on that cell |
| `text-nowrap` on a whole table with descriptive text | long names force a horizontal scroll | `text-nowrap` only on the short cells |
| `table-striped` on an ordinary table | lines already separate the rows | no stripes |
| every column in the text colour, or every column `text-secondary` | nothing leads the eye in a row | the row name, numbers and statuses in the text colour, descriptive columns `text-secondary` |
| an empty cell for a missing value | it looks like a loading error | `<span class="text-secondary">—</span>` |
| a placeholder that repeats the label, or holds the hint | it disappears when the user types | no placeholder; the hint in a `.form-text` |
| a placeholder used instead of a label | the field has no name once it is filled | a `.form-label`; an `aria-label` for a search field |
| a hint inside the label, in `.form-label-description` | that place is for a counter or a link | `.form-text` under the control |
| a row with `col-form-label` beside the control | a second form layout in the project | the label above the control |
| a narrow field alone in its line | the right edge of the form breaks | full width, or one `.row.g-3` with a related field |
| an icon in an `.input-group-text` | a box for one decorative icon | `.input-icon` |
| the `.form-text` removed when the field is invalid | the user loses the rule they just broke | `.invalid-feedback` after the control, then the `.form-text` |
| a `.card-footer.text-end` with a bare button, or the submit button at the start of a card | three footers in one project | `.card-footer > .btn-list.justify-content-end`, primary last |
| `bg-transparent`, `card-footer-transparent` or `mt-auto` on a `.card-footer` | a second kind of footer; the footer is at the bottom already | the plain `.card-footer` |
| a "View all" link centred in the footer, or in the card header | it leaves the line of the title and the first column | a plain link at the start of the `.card-footer` |
| `small` on the text of a card footer | text size is not a density tool | `card-footer text-secondary` |
| a `.row` with `.col` and `.col-auto` inside a `.card-footer` | an extra level for one line | `card-footer d-flex align-items-center`, `ms-auto` on the action |
| `btn-sm` in a `.card-footer` | the footer closes a form with 40px fields | default buttons |
| a footer that holds the only button of a content card | a footer is for forms, lists and data notes | the button in the `.card-body`, under the text |
| a `.row` with columns inside a `.list-group-item` | the item has slots that bring the gap and the ellipsis | `list-group-item-media`, `-content`, `-meta`, `-actions` |
| `list-group-hoverable` on a list with row actions | the actions are invisible on a touch screen | no `list-group-hoverable`, or `show` on the actions slot |
| a badge for a plain count or a time at the end of a list row | a badge is a label | text in `list-group-item-meta` |
| a checkbox list where only the checkbox reacts | a 16px target in a 73px row | `label.list-group-item` with the checkbox in the media slot |
| a fixed height with `overflow-auto` on a list in a dashboard card | a scroll inside a scrolling page | five items and a "View all" link in the card footer |
| `.divide-y` in a `.card-body` for a list that fills the card | the lines stop at the padding | `.list-group.list-group-flush` directly in the card |
| `small` or `mt-n1` on the description under a name | the two lines no longer match the avatar height | plain `text-secondary` |
| `me-2` or `g-2` next to a default (40px) avatar, `me-3` next to `avatar-xs` | the gap follows the avatar size | 8px up to `avatar-sm`, 16px from the default avatar up |
| `align-items-center` on an avatar next to a comment or other long text | the avatar floats in the middle of the paragraph | no `align-items-*`, the avatar stays at the top |
| a user icon in the avatar of a person | every person looks the same | initials |
| "prev" and "next" texts in a pagination | they widen the footer | arrows with an `aria-label` |
| a `.page-pretitle` that repeats the section or says "Overview" | it adds a line without information | no pretitle |
| a breadcrumb in the actions column of the page header, or a "back" link above the title | the right side is for actions; two patterns for one job | a breadcrumb in a `div.mb-1` above the title, on detail pages only |
| the status of the page's subject as a badge among the buttons or on its own line | it is part of the name, not an action | `badge bg-*-lt ms-2` inside the `h1.page-title` |
| three or more text buttons in a page header | the row wraps on a narrow screen | two buttons, the rest in a menu under a `btn btn-icon` |
| an icon on every button of a page header | the main action no longer stands out | an icon on the primary button only |
| `nav-tabs` between the page header and the body | they have no spacing of their own | a card with `card-header-tabs` |
| `me-3` on a search field next to the page action | a margin on a child | the field and the button in one `.btn-list` |
| page actions inside the first card | they belong to the page | `.col-auto.ms-auto > .btn-list` in the page header |
| two or more `btn-primary` in one header or footer | one main action per group | one `btn-primary`, the rest plain `btn` |
| `d-flex justify-content-between` to build a header row | repeats what the header row pattern does | `.row.g-2.align-items-center` with `.col` and `.col-auto.ms-auto` |
| a row of equal cards with different heights | the row has a ragged bottom edge | `row row-deck row-cards` |
| `order-*` or `d-none d-lg-block` on a side column | the visual order leaves the focus order, or a function disappears on phones | source order |
| `sticky-top` on a side column | it has no offset and sticks to the edge of the viewport | a column that scrolls with the page |
| filters on the right, or a summary on the left | controls come before the content, a summary after it | filters in a `col-lg-3` first, a summary in a `col-lg-4` last |
| a side column from `md` (`col-md-3`) | too narrow for a field on a tablet | `col-lg-3` or `col-lg-4` |
| one form stretched over the whole `container-xl`, or moved to `container-narrow` | fields over 1200px wide, or a page title that jumps between pages | the card in a `col-lg-8` at the start |
| two cards side by side for a settings menu and its content | that is the layout of filters | one card with `.row.g-0` and `border-end` |
| columns without a breakpoint (`col-4`, `col-3`) for cards | the cards stay narrow on phones | `col-sm-6 col-lg-3`, `col-md-6 col-lg-4`, `col-lg-6` |
| every card a different column width | the page loses its rhythm | one column pattern per row |
| a custom CSS class for spacing or sizing (`.my-card { padding: 24px }`) | bypasses the scale | utilities and component variants; a custom property when a component offers one |

## When the design really needs something else

If a distance or size is not reachable with the classes above, do not invent a pixel value. In this order:

1. Use the nearest step of the scale.
2. Look for a custom property on the component in its docs page and set that, with a value from the scale.
3. Tell the user which value was asked for and which step you used instead.
