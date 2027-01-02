# Anti-patterns

The habits below produce markup that works but does not look like Tabler. Check your output against the list before you hand it over. Each entry says what to look for and what to write instead.

## Spacing

| Look for | Why it is wrong | Write instead |
| --- | --- | --- |
| `me-*` or `ms-*` on a `.btn`, `.badge`, `.chip` or `.avatar` that has siblings | the margin stays when the item wraps or is last | wrap the group in `.btn-list`, `.badge-list`, `.chip-list` or `.avatar-list` |
| `mb-*` on a `.card` | cards get their distance from the grid | `.row.row-cards` with one card per column |
| `g-*` or `gy-*` together with `row-cards` | two classes fight over the same gutter | `row-cards` alone |
| `p-*` on `.card-body`, `.card-header`, `.dialog-body`, `.list-group-item` | the component already has its padding | remove it; pick `card-sm`, `card-md` or `card-lg` for a different card padding |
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
| `rounded-*` on a `.card`, `.btn`, `.form-control`, `.dialog` | the component sets its radius | remove it |
| `rounded-pill`, `btn-pill` or `btn-square` on a button | pills are for badges; a button has one shape | a default `btn` |
| `shadow`, `shadow-lg` on a card in the grid | cards are separated by a border | remove it; shadows are for elements that float above the page |

## Composition

| Look for | Why it is wrong | Write instead |
| --- | --- | --- |
| `.card` inside `.card-body` | nested borders and double padding | `.card-header`, several `.card-body`, `.list-group-flush`, or two cards in the grid |
| `.container` or `.xl:container` inside `.page-body > .xl:container` | the second container adds padding and narrows the content | one container per region |
| `py-*` or `my-*` on `.page`, `.page-wrapper`, `.page-header`, `.page-body` | the page classes set these distances | remove it |
| a `.table` inside `.card-body` | the table gets double padding and does not reach the card edge | `.table.card-table` in `.table-responsive`, directly in `.card` |
| a title written as `<h3 class="mb-3">` at the top of a card | card titles have their own class and spacing | `.card-header > .card-title`, or `.card-title` first in the body |
| an empty `.badge.bg-*` used as a status dot in a table, a list or a card | a badge is a label, and it has the wrong size for a dot | `badge theme-* theme-subtle` with the text; an empty badge is right only on an icon in a navbar `nav-link` and for presence on an avatar |
| a badge for the change next to a KPI value | it reads as a second value | coloured text with an icon: `fg-success d-inline-flex align-items-center lh-1` |
| a solid `bg-*` with `fg-white` as the icon of a KPI tile | four loud squares compete with the numbers | `theme-* theme-subtle avatar avatar-square` |
| the number written into the label of a tile ("132 Sales") | label and value cannot be scanned apart | `subheader` and `h3 m-0` |
| six KPI cards in a row with the value shrunk to `h2` | the numbers lose their weight | at most four per row; two rows of three |
| "82.40K" or "1.88M" for numbers under a million, or two decimals | precision that nobody reads, and mixed formats | the full number up to 999,999; "1.9M" from a million |
| a smaller grey unit beside the value | two sizes in one number | the unit at the value size; a word unit in the label |
| a coloured line "+12% this week" under the value | the change and the period are mixed into one line | the change beside the value, "vs last week" in `fg-secondary` |
| green for every rise and red for every fall | more errors would look good | the colour by meaning, the arrow by direction |
| "Total" in a KPI label, or Title Case | words that add nothing; the subheader is uppercase anyway | "Users", "Active users" |
| `h2.subheader` as the label of a KPI | every card becomes a heading in the outline of the page | `div.subheader` |
| a bare `<h2>` or `.page-section-title` between groups of cards | as large as the page title, so the page has two titles | `h2.subheader.mb-0` in a `col-12` of the same `.row-cards` |
| a section heading above the only group of a page, or above a single card | repeats the page title or the card title | no heading |
| an `hr` or `hr-text` between groups of cards | a line on top of the distance that already separates them | the heading and 32px |
| a button beside a section heading | a third place for actions | one plain link, or the action in a card |
| `btn-link` for Cancel in a dialog footer, or Cancel at the start with `me-auto` | three footers in one project | plain `btn` Cancel, then the primary button, both at the end |
| a menu where only some items have an icon | the labels no longer line up | icons on every item of the menu, or on none |
| `nav-tabs` in a card header to switch a period | tabs announce different content | `nav-segmented nav-sm` in `.card-actions` |
| `me-1` on an icon in front of text | half the distance a button uses | `me-2` |
| two copies of the page action, a full one from `sm` and an icon-only one for phones | duplicated markup, and a screen reader meets the action twice | one button with an icon and a text |
| an avatar in its own table column | 24px to the name, and an empty column header | one cell: `d-flex align-items-center`, avatar with `me-2` |
| a row name in the link colour | every row shouts | `class="fg-reset"` on the link |
| `form-check-inline` for a group of long or many options | the options wrap unevenly | stacked checks |
| `div.form-check` with `id` and `label for` | more markup for the same result | `label.form-check` around the input |
| `btn-check` in a `btn-group` for a value of a form | buttons do things; a value needs a select group | `form-selectgroup` |
| a `form-select` for three or four short options | the options are hidden behind a click | `form-selectgroup` |
| a `form-selectgroup` with six or more options | the group wraps into ragged lines | stacked radios; `form-select` from eight |
| a switch in a form that is sent with Save | a switch promises an effect at once | a checkbox |
| `form-switch-lg` or `form-check-label-on` / `-off` | a second size and a label that repeats the state | the default switch with one label |
| a checkbox label with a negation or a period | users have to work out what checking means | a positive statement in sentence case |
| `input type="date"` | its look and format differ per browser | the Tabler datepicker in an `input-icon` |
| a radio group with nothing checked by default | an extra click, and an empty value to validate | the most common or safest option checked |
| a submit button with `w-100` at the end of a `.dialog-body`, and no footer | the dialog has no Cancel and no fixed place for actions | `.dialog-footer` with Cancel and the primary button |
| `mb-4` between the fields of a dialog | a dialog has the same field rhythm as a card | `mb-3` |
| `dialog-top` on one dialog of many | dialogs open at two heights in one project | remove it |
| a `<div class="dialog">`, or a wrapper around the header, body and footer | the browser opens only a `<dialog>`, and the element is the panel itself | `<dialog class="dialog">` with the parts directly inside |
| a headerless dialog without a `.btn-close` | no visible way out besides the buttons | `.btn-close` as the first element of the `.dialog` |
| a form in a dialog split over several `.dialog-body` | the line cuts one form in two | one `.dialog-body` |
| `.row` with `mb-3` on every field in it | 16px too much under the last row | `.row.g-3`, fields without a margin |
| a `.table` in a card without `card-table` | the first column starts 8px before the card title | `table card-table table-vcenter` |
| a visible "Actions" header over the buttons of a row | a label for something that needs none | `th.w-1` with the label in a `visually-hidden` span |
| `text-end` on the cells of a numeric column but not on its header | the header stands at the other end of the column | `text-end` on the `th` too |
| a date, document number or amount that breaks in two lines | it no longer reads as one value | `text-nowrap` on that cell |
| `text-nowrap` on a whole table with descriptive text | long names force a horizontal scroll | `text-nowrap` only on the short cells |
| `table-striped` on an ordinary table | lines already separate the rows | no stripes |
| every column in the text colour, or every column `fg-secondary` | nothing leads the eye in a row | the row name, numbers and statuses in the text colour, descriptive columns `fg-secondary` |
| an empty cell for a missing value | it looks like a loading error | `<span class="fg-secondary">—</span>` |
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
| `small` on the text of a card footer | text size is not a density tool | `card-footer fg-secondary` |
| a `.row` with `.col` and `.col-auto` inside a `.card-footer` | an extra level for one line | `card-footer d-flex align-items-center`, `ms-auto` on the action |
| `btn-sm` in a `.card-footer` | the footer closes a form with 40px fields | default buttons |
| a footer that holds the only button of a content card | a footer is for forms, lists and data notes | the button in the `.card-body`, under the text |
| a `.row` with columns inside a `.list-group-item` | the item has slots that bring the gap and the ellipsis | `list-group-item-media`, `-content`, `-meta`, `-actions` |
| `list-group-hoverable` on a list with row actions | the actions are invisible on a touch screen | no `list-group-hoverable`, or `show` on the actions slot |
| a badge for a plain count or a time at the end of a list row | a badge is a label | text in `list-group-item-meta` |
| a checkbox list where only the checkbox reacts | a 16px target in a 73px row | `label.list-group-item` with the checkbox in the media slot |
| a fixed height with `overflow-auto` or `card-body-scrollable` on a list in a dashboard card | a scroll inside a scrolling page | five items and a "View all" link in the card footer |
| `.divide-y` in a `.card-body` for a list that fills the card | the lines stop at the padding | `.list-group.list-group-flush` directly in the card |
| `small` or `mt-n1` on the description under a name | the two lines no longer match the avatar height | plain `fg-secondary` |
| `me-2` or `g-2` next to a default (40px) avatar, `me-3` next to `avatar-xs` | the gap follows the avatar size | 8px up to `avatar-sm`, 16px from the default avatar up |
| `align-items-center` on an avatar next to a comment or other long text | the avatar floats in the middle of the paragraph | no `align-items-*`, the avatar stays at the top |
| a user icon in the avatar of a person | every person looks the same | initials |
| "prev" and "next" texts in a pagination | they widen the footer | arrows with an `aria-label` |
| a `.page-pretitle` that repeats the section or says "Overview" | it adds a line without information | no pretitle |
| a breadcrumb in the actions column of the page header, or a "back" link above the title | the right side is for actions; two patterns for one job | a breadcrumb in a `div.mb-1` above the title, on detail pages only |
| the status of the page's subject as a badge among the buttons or on its own line | it is part of the name, not an action | `badge theme-* theme-subtle ms-2` inside the `h1.page-title` |
| three or more text buttons in a page header | the row wraps on a narrow screen | two buttons, the rest in a menu under a `btn btn-icon` |
| an icon on every button of a page header | the main action no longer stands out | an icon on the primary button only |
| `nav-tabs` between the page header and the body | they have no spacing of their own | a card with `card-header-tabs` |
| `me-3` on a search field next to the page action | a margin on a child | the field and the button in one `.btn-list` |
| a primary button in the navbar | it competes with the action of every page | the action in the page header |
| eight or more items in a horizontal navbar | the row does not fit next to the brand and the tools | the sidebar, grouped with `nav-section-title` |
| a third level of menu | a menu inside a menu inside a menu | navigation inside the page: a card split by `.row.g-0`, or `card-header-tabs` |
| top-level menu items without icons, or with icons on some | the folded sidebar shows nothing for them | `nav-link-icon` and `nav-link-title` on every top-level item |
| a dark or primary navbar on one page only | the colour of the navigation is a brand decision | `data-bs-navbar-theme` once on `<html>`, or nothing |
| `btn-outline-*` or a coloured `btn-text` as the second button next to a primary one | a second coloured button competes with the first | plain `btn` |
| `btn-success`, `btn-green`, `btn-info` or another solid colour for a main action | colour is not the hierarchy | `btn-primary`; `btn-danger` only for the button that deletes |
| a solid `btn-danger` on a page, for an action that still asks for confirmation | it is louder than the main action | `btn btn-text theme-danger`; `btn-danger` in the confirmation |
| an icon at the end of a button | icons lead the label | the icon first; `icon-end` only for a direction arrow |
| an icon-only button for the action of a page or a form | the action has no name | a button with a text |
| a `btn-icon` without an `aria-label` | a screen reader announces "button" | `aria-label` and a tooltip with the same text |
| `btn-group` around unrelated actions | it reads as one control with options | `.btn-list` |
| a spinner and "Saving…" in place of the label | the button grows and moves its neighbour | `btn-loading` and `disabled` |
| `w-100` on a button in a card of the page grid | a 600px button | a button as wide as its text |
| "Submit", "OK", "Yes" or "No" as a button label | the label does not say what happens | a verb and a noun: "Send invoice" |
| Title Case in a button label | labels are sentence case | "Send invoice" |
| `<a href="#">` for an action, or a `<button>` without a `type` | a link that goes nowhere; a button that submits the form by accident | `<button type="button">`; `<a>` only with a real address |
| a submit button disabled until the form is valid | it does not say what is missing | an enabled button, errors after the click |
| `btn-primary` for the pressed state of an on/off button | it turns into the main action | the same `btn` with another text and icon, and `aria-pressed` |
| a green and a red button for accept and decline | colour is not the hierarchy | one `btn-primary`, one plain `btn` |
| a count in parentheses in a button label, or `badge-notification` for it | not the form of a count | `badge theme-primary theme-subtle ms-2` inside the button |
| `btn btn-icon btn-sm` for a small icon action | a bordered box for a secondary action | `btn btn-action`; `btn btn-action btn-sm` in a row |
| `btn btn-link` inside a sentence | 40px high in a line of text | a plain link |
| a brand-coloured button on a sign-in page | brand colours belong to marketing | `btn w-100` with the brand icon |
| a permanent "Actions" menu over a table for bulk actions | it is active with nothing selected | a header that switches to the count and the actions when rows are selected |
| a button that opens another site with no sign of it | the user leaves the app by surprise | the external-link icon at the end |
| a toast for "Copied" | it pulls the eye away from the click | the button changes in place |
| page actions inside the first card | they belong to the page | `.col-auto.ms-auto > .btn-list` in the page header |
| two or more `btn-primary` in one header or footer | one main action per group | one `btn-primary`, the rest plain `btn` |
| `d-flex justify-content-between` to build a header row | repeats what the header row pattern does | `.row.g-2.align-items-center` with `.col` and `.col-auto.ms-auto` |
| a row of equal cards with different heights | the row has a ragged bottom edge | `row row-deck row-cards` |
| `h-100` on cards in a row | every card needs the class, and nested rows break it | `row-deck` on the row |
| `card-link-pop` or `card-link-rotate` | movement on hover pulls attention from the content | `card-link` alone |
| a card with only a `card-status-*` strip for its status | colour alone carries the meaning | a `badge theme-* theme-subtle` with the text; the strip only in addition |
| a selected card built from `border-primary theme-primary theme-subtle` | a second selected state next to `card-active` | `card-active`; `card-inactive` for an unavailable one |
| `card-gradient`, `bg-primary` or `theme-* theme-subtle` on a card of an app page | the card competes with the data and with the primary button | the plain card; colour in a badge or an icon |
| `card-borderless`, `card-dashed` or `card-transparent` | a card without its frame looks broken or empty | the plain card |
| an empty dashed tile that adds an item | a second add action, far from the page header | a button in the page header |
| `card-stacked` or `card-rotate-*` | decoration that looks like a different object | the plain card |
| `card-img-top` at the natural height of each photo | the cards of a row get ragged images | a fixed ratio such as `ratio ratio-4x3` |
| `order-*` or `d-none lg:d-block` on a side column | the visual order leaves the focus order, or a function disappears on phones | source order |
| `sticky-top` on a side column | it has no offset and sticks to the edge of the viewport | a column that scrolls with the page |
| filters on the right, or a summary on the left | controls come before the content, a summary after it | filters in a `lg:col-3` first, a summary in a `lg:col-4` last |
| a side column from `md` (`md:col-3`) | too narrow for a field on a tablet | `lg:col-3` or `lg:col-4` |
| one form stretched over the whole `xl:container`, or moved to `container-narrow` | fields over 1200px wide, or a page title that jumps between pages | the card in a `lg:col-8` at the start |
| two cards side by side for a settings menu and its content | that is the layout of filters | one card with `.row.g-0` and `border-end` |
| columns without a breakpoint (`col-4`, `col-3`) for cards | the cards stay narrow on phones | `sm:col-6 lg:col-3`, `md:col-6 lg:col-4`, `lg:col-6` |
| every card a different column width | the page loses its rhythm | one column pattern per row |
| `btn-text` without `theme-danger` for a quiet action | a third weight nobody can tell from a plain button | plain `btn`, or `btn btn-action` for an icon; `btn-text` only with `theme-danger` |
| `btn-primary` in a `.card-header` | a second main action beside the one in the page header | `btn btn-sm` |
| a destructive menu item in the middle of the menu, or without `fg-danger` | easy to hit by mistake | last, `fg-danger`, after a `.menu-divider` |
| "Cancel" on a preview with nothing to cancel | promises an undo that does not exist | "Close" |
| "Next" and "Finish" in a wizard | says nothing about what happens | "Continue", and the name of the action on the last step |
| "Load more" under a table | the user cannot jump or link to a page | pagination; "Load more" only in a stream |
| a button with a hidden file input, or a dropzone for one file in a form | a custom control for what the browser already does | `<input type="file" class="form-control">` |
| an alert above the form, or "Saved" in the footer, after a save that worked | moves the layout or goes unnoticed | a toast |
| `btn-primary` for the pressed state of a toolbar toggle | reads as the main action | `active` and `aria-pressed="true"` |
| a label of four or more words, or one that wraps | the button becomes a sentence | at most three words |
| "Delete workspace" in the form footer next to "Save" | looks like a part of that form | its own card at the end of the page |
| `progress h-4`, `progress-lg` or `progress-xl` in an app page | a bar heavier than the text it explains | `progress progress-sm`, or the default for an upload |
| `progress-bar bg-primary` | repeats the default colour | `progress-bar` |
| green, yellow and red bars for the progress of tasks | colour without a rule | primary; `bg-yellow` from 90% and `bg-red` at 100% only for a limit |
| `progress-bar-striped progress-bar-animated` | decoration; the changing width already shows movement | a plain bar, or `progress-bar-indeterminate` |
| a separate bar for each part of one total | the parts cannot be compared with the whole | one `progress progress-separated` with a legend |
| a KPI trend inside the `card-body`, or a chart with axes in a small KPI card | the trend floats in padding; axes do not fit 40px | the trend outside the body with `chart-sm`; axes in their own card |
| the legend of the chart library | another font and another layout than the page | `legend-list mb-3` above the chart |
| a legend for a single series | it repeats the card title | no legend |
| a legend under the chart or pushed to the end | the series are named after they are read | `legend-list mb-3` under the title, at the start |
| a donut with six or more parts | thin slices cannot be compared | horizontal bars sorted from the largest |
| green and red for series without meaning | they read as good and bad | `primary`, `gray-400` for the previous period, the palette for categories |
| `fg-green`, `fg-red` or `fg-muted` for a trend | palette names instead of meaning | `fg-success`, `fg-danger`, `fg-secondary` |
| an `aria-label` on a chart that only names it | a screen reader learns nothing from the chart | the name and the conclusion |
| empty axes when a period has no data | it looks like a chart of zeros | "No data for this period" in the chart area |
| a full bar with "100%" for a finished task | looks like a task that still runs | `badge theme-success theme-subtle` "Done" |
| `aria-label="38% Complete"` with the same text in a `visually-hidden` span | read twice, and never says what is measured | `aria-label="Storage used"` and `aria-valuenow` |
| a progress bar with "Step 2 of 4" in the footer of a wizard | the progress sits next to the buttons, away from the title | `progress-steps` beside the step count, above the title |
| a solid `badge bg-success` for a status | as loud as a notification | `badge theme-success theme-subtle` |
| a different palette colour for each status | nobody learns eight colours | the five meanings; statuses share a colour |
| "PAID" or "paid" in a badge | shouts, or looks unfinished | sentence case: "Paid" |
| an icon inside a status badge | the colour and the text already say it | the text alone |
| `badge-pill`, `badge-outline`, `badge-sm` or `badge-lg` in an app page | a second badge style on one page | the default badge |
| `<a class="badge">` that filters the list | a label that acts like a button | a filter above the table |
| a `span.chip` without a `chip-dismiss` as a read-only label | a chip promises it can be removed | `badge` |
| four or five badges in a table cell | the row wraps and grows | two badges and "+3" in `fg-secondary` |
| "4 new" or "(12)" beside a tab or a title | a sentence inside a counter | the number alone in `badge theme-secondary theme-subtle ms-2` |
| a `ribbon` on a card of an app page | decoration from a pricing table | `badge theme-primary theme-subtle ms-2` beside the title |
| a `btn` inside an alert | makes the alert taller and competes with the buttons of the page | one `.alert-action` link |
| `alert-success` after a save | stays on the page and moves the layout | a toast |
| an alert without an icon, or in a palette colour (`alert-purple`) | the type is carried by colour alone, or by no rule | `alert-danger`, `alert-warning` or `alert-info` with its icon |
| a `btn-close` on a danger or warning alert | the problem stays after the alert is gone | no close; the alert goes when the cause does |
| `alert-important` or `alert-minor` for an ordinary message | a second and third look for the same thing | the default alert |
| two or three alerts stacked | nobody reads the second | one alert with a `ul.alert-list` |
| "Error!" or "An error occurred!" | says nothing about what to do | what happened and what to do, with a full stop |
| an alert that sums up field errors ("Fix 1 error") | repeats what the fields already show | `invalid-feedback` at the field |
| a full-width alert above a form that sits in a `lg:col-8` | wider than the thing it is about | the alert in the same column |
| a toast for an error | it is gone before the user can act on it | an alert, or `invalid-feedback` at the field |
| a toast after every action ("Notifications turned on") | repeats what the screen already shows | no toast when the result is visible |
| `toast-success`, or a coloured icon in a toast | a toast is always good news, so the colour says nothing | a neutral toast |
| a `.toast-header` with the app name above "Settings saved" | two rows for three words | a `.toast-body` alone |
| "Your invoice has been successfully sent to the client." | too long to read in five seconds | "Invoice sent" |
| `data-bs-autohide="false"` on a confirmation | the user has to close what needs no answer | the default 5 seconds |
| five toasts stacked | they cover the page | at most three |
| a drawer without `drawer-floating` | two panel styles in one app | `drawer drawer-end drawer-floating` |
| `drawer-start` for filters or details, or `drawer-bottom` in an app | the start side belongs to navigation | `drawer-end` |
| a panel without a header, with a `btn-close` floating over the content | nothing names what is open | `.drawer-header` with a title and the `btn-close` |
| buttons at the end of the `.drawer-body`, or full-width buttons in a panel | they scroll away, or look like a phone sheet | `.drawer-footer` with a `.btn-list.justify-content-end` |
| cards inside a drawer | a frame inside a frame | fields in the body, sections with `h3.subheader` |
| a form for editing in the preview panel of a row | the preview turns into a second page | facts in a `datagrid` and a link to the page |
| a plain `title` as the name of an icon button | it appears late, only under the mouse, never on keyboard focus | `data-bs-toggle="tooltip"` with the `title` |
| a tooltip on a button with a text | it repeats the label or hides what the button should say | a clearer button text |
| a tooltip with a sentence, a period or `data-bs-html` | a tooltip is a name, not a help text | one to four words; a `.form-text` or a popover for more |
| `data-bs-placement` on a tooltip | the tooltip already flips at the edge of the window | no placement |
| a tooltip on an info icon next to a label | the hint is hidden and cannot be reached from the keyboard | `.form-text` under the field |
| the only hint of a field in a `form-help` popover | users have to click to fill the field in | `.form-text`; the popover only for extra detail |
| `data-bs-trigger="hover"` or `"focus"` on a popover | hover locks out the keyboard, focus closes it before a link works | the default click |
| a form or a menu of actions in a popover | a popover has no focus handling for either | a dialog; a `menu` |
| a disabled button with its reason only in a tooltip | the reason is hidden, and a disabled button fires no events | the reason as text next to the action |
| `tabindex="0"` on every tracking block or chart point | dozens of tab stops for one fact | a text summary next to the marks |
| `datagrid-cols-3` on a group of facts | the fixed columns have no breakpoints and are squeezed on a phone | a plain `datagrid` |
| `style="--tblr-datagrid-padding: 1rem"` on a datagrid | every card gets its own rhythm | the built-in 24px |
| a switch, an input or a progress bar as a datagrid value | facts turn into a form without a submit | text ("Enabled", "68%"); "Edit" in `.card-actions` |
| `text-truncate` on a datagrid value | the fact cannot be read anywhere else | let it wrap; `text-break` for a hash or a token |
| a datagrid item left out when the value is missing | the grid changes from record to record | `<span class="fg-secondary">—</span>` |
| a pencil button beside each fact | every item grows and the card fills with icons | one "Edit" as `btn btn-sm` in `.card-actions` |
| a panel that opens another panel | the user loses track of the layers | one panel; only a confirmation dialog above it |
| a column of filters above the table on a phone | the table starts below the fold | `lg:drawer`, opened by a "Filters" button |
| a `btn-group` of three buttons as a view switch | buttons do things; a switch shows a state | `nav nav-segmented` |
| `nav-pills` or `nav-underline` for the tabs of a card | a second tab style | `nav nav-tabs card-header-tabs` |
| a card title above the tabs | two header rows for one card | the tabs alone |
| six or more tabs | they wrap into two rows | a side menu inside the card |
| icons in tabs | the tabs get wider and no clearer | text |
| a button or an `ms-auto` tab at the end of the tab row | reads as one more tab | the action inside the tab content |
| a `disabled` tab | a door that does not open | leave the tab out |
| a `nav-segmented` with seven options | does not fit in a card header | `form-select form-select-sm` |
| a spinner in the middle of an empty card | says nothing about what is coming, and the card jumps when it arrives | a skeleton of `.placeholder` rows |
| an indeterminate bar for a list or a table that loads | the bar is for an operation, not for content | a skeleton |
| equal full-width `placeholder` bars | reads as a striped box, not as text | a title line and a `placeholder-xs` line with different `col-*` widths |
| a skeleton of the card title and of the buttons | hides what is already known | real title and actions, skeleton only for the data |
| twenty skeleton rows for a page of twenty | a wall of grey | three to five rows |
| rows that turn into a skeleton again on every sort or page change | the table flashes | `dimmer active` over the old rows |
| `text-shimmer` "Loading invoices" in a card | shimmer is for content being written | a skeleton |
| a page loader on every navigation | the layout disappears and comes back | the real page header and skeleton cards |
| `stepper-horizontal` in a narrow column | the stage names break into several lines | the vertical `stepper`, or `md:stepper-horizontal` |
| `stepper-green`, numbers on named stages | colour and numbers add nothing to named stages | `stepper stepper-dots` |
| `stepper` without `aria-label` and `aria-current="step"` | a screen reader hears a plain list | `ol.stepper` with both |
| `steps-counter` or `breadcrumb-arrows` for a checkout | a second wizard pattern | `progress-steps` with "Step 2 of 3" |
| a `timeline` for an activity feed | a line between unrelated events | `list-group list-group-flush` with avatars |
| a `card` around each timeline event | a stack of boxes inside a box | `div.timeline-event-card` in one card |
| a solid or brand colour on a timeline icon | every event shouts | grey; `theme-success theme-subtle` or `theme-danger theme-subtle` for events that mean something |
| an `h2.h4` title and a `float-end` time in an event | headings for a log line; the float breaks on wrap | `d-flex` with `fw-medium` and `ms-auto fg-secondary` |
| "10 hrs ago" for an event from last month | the reader has to count | a date after seven days, in `<time datetime>` |
| "January 01, 2024", "2024-01-01" or "01/01/2024" as a displayed date | a wide column, or a date read two ways | "Jan 1, 2024" |
| a relative time ("3 weeks ago") in a table | dates cannot be compared or sorted by eye | a date; relative time only in a feed |
| "2 hrs ago", "5 mins ago", "2h" | abbreviations the reader has to decode | "2 hours ago", "5 minutes ago" |
| "$1200" next to "$48,920", or "$1.800,00" | two number formats on one page | "$1,200.00", a comma for thousands and a dot for decimals |
| "$49" in an invoice, "$887.50" in the same column | amounts do not line up | two decimals for every amount paid or to be paid |
| "339.0k", "46.23k" | lower case, too many decimals | "339K", "46.2K"; the full number in a table |
| a date field with placeholder "DD/MM/YYYY" or "Select a date" | the placeholder is an instruction | the datepicker in the browser format, no placeholder |
| "N/A", "None" or an empty cell | each missing value looks different | `<span class="fg-secondary">—</span>` |
| an accordion for the sections of a form | required fields hide behind a click | sections with `card-title` or `subheader` headings |
| `accordion-gap` or `accordion-inverted` | a second and third accordion look | `accordion-flush` in a card, the default outside one |
| a plus toggle or an icon before each accordion title | extra marks that say nothing | the default chevron, text only |
| the same `name` on every accordion item | opening one answer closes the other and the page jumps | independent items |
| the first accordion item open on load | hides that the list is a list of questions | all items closed |
| `accordion-button` with `data-bs-toggle="collapse"` | the class is gone in 2.0, so the header has no style | `details` with `summary class="accordion-header"` |
| "Home" or the current page in a breadcrumb | repeats the navigation and the title | only the parents, at most three |
| `breadcrumb-arrows`, `breadcrumb-dots` | a second divider style | the default "/" |
| a breadcrumb in the link colour | competes with the title and the primary button | `breadcrumb-muted` |
| `.tag`, `.tag-list` or any `.tag-*` class | deprecated aliases that go away with `$enable-deprecated: false` | `.chip`, `.chip-list` and the `.chip-*` parts |
| a text field with a hand-made `chip-list` for values from a list | a second multi-select | a combobox with `multiple` |
| chips with `chip-check` for a form value | a second checkbox style in a form | `form-selectgroup-pills` |
| several `.active` chips in a row of quick filters, or no "All" | the row stops reading as one choice | one `.active` chip with `aria-pressed`, "All" first; combined filters in the filter drawer |
| active filters as bare values ("Paid") with no way to clear them | the reader cannot tell which filter a value belongs to | "Status: Paid" chips and "Clear all" |
| colour dots, a `chip-icon`, a `chip-badge` or a `chip-payment` in a chip | decoration that says nothing | text; a `chip-img` for a person, a `chip-flag` for a country |
| `data-bs-tags-overflow="wrap"` in a toolbar | the field grows with every value | the default `count` |
| chips inside a text field | a custom control with no keyboard model | a field, an "Add" button and a `chip-list` under it |
| draggable chips (`cursor-move`) | a chip is not a list item | a `list-group` with a handle |
| a chip with a dismiss button that is also a link or a button | one click target for two meanings | `span.chip` with a `chip-dismiss` |
| a `button.chip` for an action ("Add filter") | an action that looks like a value | `btn btn-sm` |
| a `.disabled` chip, or a `chip-dismiss` that does nothing | a control that promises an action it cannot do | a chip without a dismiss button |
| `btn-close` inside a chip | the old tag markup, without the dismiss plugin and its focus handling | `button.chip-dismiss` with `data-bs-dismiss="chip"` |
| a standalone error page for a 404 or a 403 inside a signed-in app | the user loses the navigation and the way back | the frame of the app with an `.empty` in the `.page-body` |
| the same "Oops… You just found an error page" title on every error | the title says nothing about what happened | a title that names the error: "Page not found", "Something went wrong" |
| "Take me home" with an arrow on every error page | the arrow means "back", and on maintenance the button leads to the same page | "Go to" the start page for 404 and 403, "Try again" for 500 and 503, no button for maintenance |
| an illustration and the error code in `.empty-header` together | two pictures for one message | the illustration when Tabler has one, otherwise the code |
| an `.empty` of an error page inside a `card` | a frame around a whole page | the `.empty` straight in the `.container-tight` |
| `border-top-wide border-primary` on the `body` of an error page | a frame no other page has | the logo above the `.empty`, as on the sign in page |
| an exception message or a stack trace on an error page | means nothing to the user and shows the internals | "Error ID: `<code>…</code>`" in `p.fg-secondary.small` |
| "We'll be back shortly" on the maintenance page when the time is known | the user cannot plan around it | "We'll be back by 2:00 PM UTC." with a `<time datetime>` |
| an error page that returns HTTP 200 | search engines and monitoring see a normal page | the real status: 404, 403, 500 or 503 |
| a custom CSS class for spacing or sizing (`.my-card { padding: 24px }`) | bypasses the scale | utilities and component variants; a custom property when a component offers one |

## When the design really needs something else

If a distance or size is not reachable with the classes above, do not invent a pixel value. In this order:

1. Use the nearest step of the scale.
2. Look for a custom property on the component in its docs page and set that, with a value from the scale.
3. Tell the user which value was asked for and which step you used instead.
