# @tabler/docs

## 1.9.1

### Patch Changes

- 1de175d: Updated the docs sidebar to list every page under visible group headings instead of collapsed groups.

## 1.9.0

### Minor Changes

- 8fa42d8: Added an accordion built on native `<details>` and `<summary>`, with a height animation and no JavaScript.
- 1109087: Added `AlertDialog` with `confirm()` and `alert()`, a modal that replaces `window.confirm()` and `window.alert()`.
- c9ec941: Added the Bento component with `.bento`, `.bento-dense` and `.bento-wide`, `.bento-tall`, `.bento-large`, `.bento-full` tiles.
- 0905ff3: Added `.card-backdrop` and `.card-backdrop-start`, a decoration under the card content that fades towards it.
- b3ee8eb: Added a character counter for text fields: `data-bs-char-count`, the `.char-count` class and the `CharCount` plugin.
- d02c880: Added `Colorpicker` plugin (`data-bs-toggle="colorpicker"`) to `tabler.js`, replacing Coloris, with `oklch()` and swatches.
- 013774f: Added `Datatable` plugin (`data-bs-toggle="datatable"`) to `tabler.js` for table sort, search and pagination, replacing List.js.
- 7096c3e: Added a copy button to every docs code block, links on section headings and an "On this page" list on small screens.
- 34acb07: Added a "Copy prompt" button to docs pages, with a menu to copy the page, open it in a chat or add the Tabler MCP server.
- 83ae0e9: Added a compact dropdown section to the dropdown docs page.
- ef2a5f7: Added docs pages for the flex, padding, gap, position, overflow and text utilities.
- 7096c3e: Updated the docs design: a new homepage, search in the navbar, and examples with their code in one frame that folds long code.
- 56bc89a: Added `.form-adorn` and `.form-ghost` for inputs with icons or text, such as a currency or a unit, inside the frame.
- 68ef555: Added `.form-check-sm` for small checkboxes, radios and switches, and `size="sm"` to the `Check` component.
- 689e455: Added an experimental `.form-select-custom` select built on the CSS `appearance: base-select` API.
- 84bc787: Added the Image diff component with `.image-diff`, `.image-diff-before`, `.image-diff-after` and `.image-diff-resizer` classes.
- 858890b: Added `.list-marker` for lists with CSS markers, with four icons and `.list-marker-{color}` classes.
- 7b6d781: Added the Masonry component with `.masonry` and `.masonry-item` classes for tiles of different heights in equal lanes.
- 265dbe1: Added `Lightbox` plugin (`data-bs-toggle="lightbox"`) to `tabler.js`, replacing fslightbox, and raised its size limits.
- a5ee7d8: Added a built-in `Rating` plugin with half stars, clearable and readonly modes, replacing `star-rating.js`.
- 74e15f4: Added `Typed` plugin (`data-bs-toggle="typed"`) for typewriter text, replacing typed.js; `tabler.js` size limits raised by 1 kB.
- ee21bbe: Added a `PasswordToggle` component with `data-bs-toggle="password"` to show and hide password fields.
- bd75574: Added `Player` plugin (`data-bs-toggle="player"`) for video and audio files, YouTube and Vimeo, replacing Plyr.
- 1ede965: Added the Rail component and the `tabler-rail.js` add-on that draw a graph of lines and nodes next to list or table rows.
- 85b3b77: Added `RangeSlider` plugin on native `.form-range` inputs with fill, two handles, tooltips and ticks, replacing noUiSlider.
- cabd1f8: Added scroll shadow examples to the cards, tables and dropdowns pages, and the Scroll shadows utilities docs page.
- 78bdd68: Added `--tblr-scroll-shadow-offset-start` to keep a sticky first column out of the scroll shadow.
- c31a204: Added `Signature` plugin (`data-bs-toggle="signature"`) with undo, pen color and PNG or SVG export, replacing `signature_pad`.
- 7da1827: Added `data-bs-segments` and `data-bs-segment-gap` options that split a circle sparkline into equal parts.
- 4e2b23a: Added the `Stepper` component: a vertical or horizontal step list with numbers or `.stepper-dots`, colors and `.stepper-overflow`.
- 78bdd68: Added `.table-sticky-start` to keep the first column of a wide table visible while it scrolls sideways.
- 2ca62f7: Added `.table-sticky` to keep the table header visible while the page or the table wrapper scrolls.
- 5fbf3f4: Added the `tabler-design` agent skill with spacing, sizing and page composition rules, served from `/.well-known/agent-skills/`.
- a303982: Added `.text-tabular` for digits of equal width, and used it by default in `.trending` and countup.
- 2fd896d: Added `TimeAgo` plugin (`data-bs-toggle="time-ago"`) for relative dates; minified bundle size limits raised to 70 kB.
- 8ec1c8a: Added `Tour` plugin (`data-bs-toggle="tour"`) to `tabler.js` for guided page tours, replacing Driver.js.
- dedc615: Added a six-step shadow scale with `--tblr-shadow-strength`, `.shadow-{color}` and `.shadow-opacity-*` utilities.

### Patch Changes

- 1a16c7f: Updated the 79 demo photos in `static/photos` and `photos.json` to a new AI-generated set with new file names.
- 4786e9c: Updated the product photos in `static/products` and the product names in `products.json` to a new AI-generated set.
- 5dbd3ce: Updated dismissible alerts to fade out with an ease-out curve when closed, with `$alert-transition-*` variables.
- 14190d5: Added all CSS variables of buttons, dropdowns, navs and pagination to their Sass token maps.
- 5ab8482: Added a card fullscreen toggle: `data-bs-toggle="card-fullscreen"`, the `.card-fullscreen` class and `CardFullscreen` plugin.
- 761fe9c: Added `.card-toggle`: a chevron button on the bottom edge of a card that shows and hides a collapsed part of it.
- 9423ec0: Added `autoplay` and `ends` options and a `.carousel-control-play-pause` button to Carousel.
- 71e49ba: Added a `clearable` option and a `clear()` method to `Combobox`, with remove buttons on the tags of a multiple select.
- 71e49ba: Added a `create` option to `Combobox` for adding a new option from the text typed in the search field.
- cce34d2: Added `getValue()` and `setValue()` methods to `Combobox`, and `refresh()` for a combobox written in the markup.
- dbf1be6: Added a `load` option to `Combobox` for loading options from a server, with paging, `loadDelay` and `minLength`.
- 71e49ba: Added a `render` option to `Combobox` with `option`, `value` and `tag` functions for custom markup.
- f09280b: Updated the demo pages to use the native `Combobox` plugin (`data-bs-toggle="combobox"`) instead of Tom Select.
- da608be: Added a `sortable` option to `Combobox` for reordering the tags of a multiple select by drag and drop or keyboard.
- 14190d5: Added Sass token maps such as `$card-tokens` and `$btn-tokens` to 24 components, with the `defaults()` and `tokens()` helpers.
- 6a14f44: Added `set-container()` and `container-breakpoint-*` Sass mixins for container queries, matching Bootstrap 6.
- 43985c6: Updated buttons and form controls to share one horizontal padding per size: `10px`, `14px`, `18px` and `22px`.
- 43985c6: Updated the radius of buttons and form controls to `6px`, `10px`, `14px` and `18px`, set by `$input-btn-border-radius`.
- 3ba7b79: Updated the Web Analytics dashboard KPI layout and number formats, and added an `inverted` prop to `Trending`.
- 8623caf: Updated pages from `.text-muted` to `.text-secondary`; the `muted` color name still works but is deprecated.
- cac3482: Fixed wrong facts and examples in the docs of the 1.9 upgrade, `Toast`, `Datatable`, `Tour`, color picker and scroll shadows.
- a398927: Fixed the empty list of guides in the markdown version of the Upgrade and Frameworks docs pages.
- 71771c5: Updated docs code highlighting with a custom `tabler-light` Shiki theme and bracket pair colors.
- e97a787: Added a green or red background to added and removed lines in docs `diff` code blocks.
- 7096c3e: Fixed the Flags and Payments tables pushing docs pages wider than a phone screen.
- ab68753: Updated the docs section menu (UI Kit, Icons, Emails, ...) to a `.navbar` with a `.nav-overflow` dropdown.
- 7096c3e: Fixed the "On this page" list in the docs, which highlighted the next section instead of the current one.
- b516d3a: Fixed the invisible track, fill and ticks of `.form-range` and `.range-slider` in Windows High Contrast mode.
- 8623caf: Fixed the border radius values and their uses in the `tabler-design` agent skill.
- de7d902: Updated the focus ring to a contrast of 3:1 with a higher `$focus-ring-opacity` and a lighter color in dark mode.
- 0da83dd: Added `.icon-flip-rtl` to mirror arrows and chevrons in RTL, used in pagination and buttons.
- 5e47507: Updated `iframe` to `color-scheme: light dark`, so embeds follow the OS setting instead of the page theme.
- bb50cd0: Added `tabler-fonts.css` to turn on the Inter and JetBrains Mono variable fonts from `dist/fonts`.
- 14190d5: Added Sass token maps to 51 more components, such as `$table-tokens`, `$popover-tokens` and `$control-tokens`.
- e6b8de9: Added `$navbar-vertical-breakpoints` to generate the vertical sidebar only for the listed `navbar-expand-*` breakpoints.
- 5edea0b: Updated Prettier to v3.10.2 and `prettier-plugin-astro` to v1.1.2, and reformatted the `.astro` files.
- 3cafbfc: Added `.progress-header`, `.progress-label`, `.progress-description` and `.progress-value` for the text above a progress bar.
- 59d4ff7: Removed the polar area and box plot examples from the charts preview page and the chart docs.
- d4900a9: Fixed the scrollable dropdown example losing its shadow: `scroll-shadow-y` now goes on an inner `dropdown-menu-scrollable`.
- de7d902: Updated small text to 12px: `$font-size-sm`, `$small-font-size` and the table headings in the docs.
- 14190d5: Added `$modal-tokens`, `$toast-tokens`, `$list-group-tokens` and `$navbar-tokens` Sass maps to change component CSS variables.
- 4e2b23a: Updated `.steps` and `.step-item` to deprecated: they still work until 2.0, use `.stepper` and `.stepper-item` instead.
- ee21bbe: Fixed `Strength` not finding a password field that is shown as text, by matching its `autocomplete` value.
- a303982: Updated number columns in demo tables, such as `Invoices` and the store pages, to align right with `.text-tabular`.
- 8623caf: Updated the text shimmer fade and the calendar focus shadow to `0.3s`.
- 0b1f0eb: Fixed `tabler.js` to keep a server-rendered `data-bs-theme` when the system color scheme changes.
- b1e31b9: Added `data-bs-theme-shadow`, `data-bs-theme-border-width` and `data-bs-theme-density` theme settings.
- 40b629c: Added `tabler.setTheme()`, `tabler.getTheme()` and the `data-bs-theme-value` attribute to switch the color mode without a reload.
- 8623caf: Added a simple toast and a toast with an action to the toast demo and docs pages, and removed the cookie toast.
- 858890b: Updated the pricing, store and delete modal lists to use `.list-marker` and `.list-icon`.
- f862172: Updated Tabler Icons to v3.60.0.
- a398927: Updated the 1.9 upgrade guide and the `tabler-upgrade` skill with the new plugins, deprecated libraries and dark border colors.
- 187af64: Updated the 1.9 upgrade guide with the new radius scale, deprecated libraries, card header padding and `iframe` color scheme.
- 0b1f0eb: Updated the 1.9 upgrade guide with the dropdown caret, bundle size, motion, new classes and more visual changes.
- 6e504aa: Added `--tblr-form-feedback-icon-valid` and `--tblr-form-feedback-icon-invalid` tokens for the form validation icons.
- 3b738aa: Added `integrity` hashes to the vector map CDN tags and linked the minified `maps/world.min.js`.
- de7d902: Fixed the blue text area of the dark `Wysiwyg` editor and the order status that repeated the Paid badge.

## 1.8.8

### Patch Changes

- a8dc352: Fixed the Submenu example on the Dropdown docs page, where a click on the nested toggle closed the whole menu.
- a8dc352: Removed the horizontal padding from `.docs-pagination`, so the page links line up with the content.
- a8dc352: Fixed the sidebar examples on the Page layouts docs page, which covered the site header while scrolling.
- 9904d3c: Fixed the `github.svg` brand logo showing as an empty box in `.mention-app` and other background images.
- a8dc352: Updated the Navbars, Page layouts and Dropdown docs examples: navbars sit flush with the frame and open menus fit inside.
- 3b4da66: Added missing `<!-- BEGIN … -->` markers to the layouts, sidebar and page header, and removed duplicated ones.

## 1.8.7

### Patch Changes

- d639149: Fixed validation styles of `.phone-input`, `.otp` and combobox in `.was-validated` and `data-bs-validate` forms.
- d639149: Fixed `NumberInput` putting the old value back after the user clears the field.
- d639149: Fixed `NumberInput` turning a typed `12.50` into `1250` in a field with a whole `step`.
- cb163eb: Fixed `OtpInput` ignoring a pasted WebOTP SMS that contains the same code twice.

## 1.8.6

### Patch Changes

- 7f07ecf: Updated the description in the Related cards on docs pages to `0.875rem`.
- 38c294c: Added an empty state example for horizontally scrolling tables.
- b3acbe4: Fixed `OtpInput` filling a wrong code when a pasted SMS holds other digits or letters.

## 1.8.5

### Patch Changes

- ddc3eec: Added an MCP Server Card to the docs and listed the Tabler MCP server in `ai-catalog.json`.
- 257a6f1: Fixed the datepicker accepting typed dates outside `data-bs-date-min` and `data-bs-date-max`.
- da67505: Fixed the "Copy to LLM" button keeping its "Copied" label after two clicks and copying error pages.
- 257a6f1: Fixed the number input rounding values with `step="any"`, fractional bounds and very small steps.

## 1.8.4

### Patch Changes

- e021632: Added a `/.well-known/search` endpoint to the docs, so AI agents can search every page and get the results as markdown.
- 6780044: Fixed the small click target of `.input-group-link`: it is now at least 24px and needs no utility classes on a `button`.

## 1.8.3

### Patch Changes

- f41af1f: Added `.card-print-keep` to keep a single card on one page when printed.
- 26bb38a: Updated the CRM dashboard KPI row, card headers, badges and number formats, and added an `inverted` prop to `Trending`.
- 7c99c6e: Added an Accessibility page to Getting started, covering contrast, focus, screen readers, reduced motion and touch targets.
- cddec51: Added `.bg-cover`, `.bg-white-overlay` and `.bg-dark-overlay` examples to the background blur docs.
- 45ed4bc: Added a `.card-footer-borderless` example and class reference entry to the card docs.
- bbb4c3f: Added a docs page for `@tabler/icons-hono`, the Tabler Icons package for Hono JSX.
- 74e1040: Added an `icon` to the front matter of every docs page, shown on the index and Related cards.
- 2efeb54: Updated the docs search from Algolia DocSearch to a Pagefind index built with the site.
- 74e1040: Updated the docs previous/next links to plain one-line links and the Related cards to roomier cards with the page icon on top.
- cd39078: Updated the docs prose with consistent contractions, shorter sentences and plain list items.
- ef5147e: Added section tabs below the docs navbar and limited the sidebar menu to the active section.
- 0f83f8b: Fixed docs search results leading to a 404 by redirecting `/ui/components/tinymce` and `/ui/layout/navs-tabls`.
- ddd3127: Added an input group example with `.invalid-feedback` and a class reference with `.has-validation` to the validation docs.
- 383ab81: Fixed a blank first page when printing a `.card` taller than one page, such as the invoice.
- cb46ef8: Fixed the icon count in `icons-info.json` to include filled icons, not only outline ones.

## 1.8.2

### Patch Changes

- b65ab50: Fixed docs examples and facts that did not match the code, and added `data-bs-config`, `.navbar-end` and the array `placement` of the datepicker.
- 5f19fc9: Updated the Docs for LLMs page to Using Tabler with AI at `/ui/getting-started/ai`, with tables of `llms.txt` files and skills.
- af02c19: Fixed stale CSS and JS on the docs site after a deploy by adding a `?v=` version to the asset links in `DocsLayout`.
- 25a8daf: Updated the docs layout to load minified Tabler CSS and JS files (`.min.css`, `.min.js`) in production.
- f01e241: Fixed the double gap before labels in the dropdown demos, and the checkbox example in the dropdown docs that used radios.
- bc66bef: Fixed code blocks from the `Code` component staying dark in light mode on docs pages.
- 8643aca: Fixed OTP input pasting over a filled code and added native `input` and `change` events on the field.

## 1.8.1

### Patch Changes

- b950175: Fixed docs page descriptions, summaries, empty sections, empty table cells and "see above" links so AI search and assistants can read them.
- 69424d8: Added a subtle border to code blocks in the documentation.
- d6eaeee: Added a color swatch in front of inline code that holds a color value, like `#1877bd`, in the docs.
- 604766e: Fixed wrong facts in the docs, including the margin size table, the React and Vue setup, the plugins overview and the Sass setup.
- 7a0128f: Fixed wrong facts and wordy prose on docs pages, including `.antialiased`, `.carousel-indicators-dot` and button badges.
- 2ccde5d: Added related page links to 65 docs pages, including the icon, flag and payment libraries, framework guides and plugins.
- 25bcf43: Fixed the `navbar` theme parameter being removed from page urls sent to analytics.
- 3d23f40: Fixed the Documentation link in the Help menu and added links on the Tabler Emails and Introduction docs pages.
- 479582b: Fixed docs tables with long sentences in the first column, such as the upgrade guide overview, so they wrap instead of scrolling.
- d07aa1e: Updated the prose of the getting-started docs pages, including framework guides and upgrade guides, in plainer English.
- 4b1f64c: Fixed brown stars in `.stars` with a `--tblr-stars-active-color` variable and a `.star.active` state.

## 1.8.0

### Minor Changes

- e1c3e58: Added Banner component: a `.banner` strip above the navbar that stays closed with `data-bs-banner-id`.
- e1c3e58: Added Code block component: `.code-block` with a header, copy button, line numbers, highlighted lines and a max height variant.
- e1c3e58: Added Combobox component for `<select>` and markup, with `.combobox-toggle`, tags, search, and a demo page.
- e1c3e58: Added a native `Dropzone` plugin (`data-bs-toggle="dropzone"`) with a file list and optional upload, replacing Dropzone.js.
- e1c3e58: Added File icon component: `.file-icon` draws a sheet with the format from `data-type` on a colored label.
- e1c3e58: Added a Tabler Flags docs section with `@tabler/flags-*` library pages; `/ui/plugins/flags` now redirects to `/flags/css`.
- e1c3e58: Added opt-in `form[data-bs-validate]` mode that styles fields with `:user-invalid` and `:user-valid`.
- e1c3e58: Added `.grid-bento` and `.g-row-*` classes for bento grid layouts, with a demo page and docs.
- e1c3e58: Added Phone input component: a `type="tel"` field with a country picker built on the Combobox, with flags and dial codes.
- e1c3e58: Added the `Toggler` plugin, which toggles a class or an attribute on click with `data-bs-toggle="toggler"`.

### Patch Changes

- e1c3e58: Added animated check, radio and switch marks, tuned with the `--tblr-control-transition-*` CSS variables.
- 65ffe81: Updated `astro` to 7.4.12, `@astrojs/mdx` to 8.1.6 and `@astrojs/vercel` to 11.0.22.
- e1c3e58: Added a default `aria-pressed` to `[data-bs-toggle="button"]` buttons on load, based on `.active`.
- e1c3e58: Added `.card-gradient-animated-hover` to animate a gradient card only on hover or keyboard focus.
- e1c3e58: Updated `pre` and `.code-block` to a light surface in light mode and removed the `.code-block` header fill and bottom margin.
- e1c3e58: Added CSS variables to loaders, timeline, stars, placeholder, button group, pricing, social, flags, payments and nav-overflow.
- e1c3e58: Fixed narrow `.card` examples in the docs so a single card sits in the middle of the example area.
- 4ab8130: Updated the docs layout to a flat, full-width page with a centered content column and a sticky menu.
- e1c3e58: Added a section on `tabler.init()` and `tabler.dispose()` for markup added after page load to the installation page.
- e1c3e58: Added the `--tblr-floating-gap` variable to set the gap of the floating navbar, sidebar and offcanvas in one place.
- e1c3e58: Added responsive `.justify-self-start`, `.justify-self-end`, and `.justify-self-center` utilities.
- e1c3e58: Added `.hover-lift` helper that raises an element and deepens its shadow on `:hover` and `:focus-visible`.
- e1c3e58: Added a native `InputMask` with number and date types, `tokens` and `data-mask-ranges`, so IMask is no longer needed.
- e1c3e58: Added `--tblr-nav-bordered-*` CSS variables for border, gap and active link styles to `.nav-bordered`.
- e1c3e58: Added swipe to dismiss, `.offcanvas-inset` and `--tblr-offcanvas-backdrop-blur` to Offcanvas.
- b9cbd37: Fixed the Page layouts examples, footer placement, and skip-link guidance to match the preview layout.
- e1c3e58: Added `.placeholder-pulse` as an alias of `.placeholder-glow` for the placeholder opacity animation.
- e1c3e58: Added stacked modals: a modal with `data-bs-stacked="true"` opens on top of the open modal instead of replacing it.
- 9adec1e: Added `--tblr-{color}-text` shades, used by outline and ghost buttons, alerts and statuses, and runtime `-fg` colors.
- e1c3e58: Added `SelectAll` plugin for selectable tables and lists, and `.selection-toolbar` for bulk actions on selected rows.
- e1c3e58: Added `.text-truncate-2` to `.text-truncate-5` utilities that cut text after a set number of lines.
- e1c3e58: Added Promise return values to `show()`, `hide()`, `toggle()` and `close()` that resolve when the transition ends.

## 1.7.5

### Patch Changes

- b0a29f9: Updated the Datepicker docs to note that `vcpOptions` are passed to Vanilla Calendar Pro unchecked.
- 81c2442: Fixed the map `library` option so a `data-bs-library` attribute only loads the module from the same origin as the page.

## 1.7.4

### Patch Changes

- f7ab6f7: Fixed table of contents links in the docs not updating the URL `#fragment` after clicking.

## 1.7.3

No changes in this release.

## 1.7.2

### Patch Changes

- 40a1a91: Fixed a chart tooltip crash when the `thousands` or `suffix-k` axis formatter gets an empty value.

## 1.7.1

### Patch Changes

- 74f6193: Fixed the heading order on the dashboard and other preview pages so no heading level is skipped.
- f076113: Fixed the arrow position and the room kept for it in `.form-select-sm` and `.form-select-lg`.
- 9beef3a: Updated the demo `Toast` to use `role="status"` and `aria-live="polite"` by default, with an `urgent` prop for `alert`.

## 1.7.0

### Minor Changes

- ace9a4f: Added `.datagrid-horizontal` and `.datagrid-cols-{n}` classes and more datagrid examples and docs.
- 6cd45d0: Added the Icon design guide page to the Tabler Icons docs, with the SVG format, naming rules and icon requests.
- 8f00eab: Added the Forms → CSS variables page: the control scale, state colors and every `--tblr-control-*`, add-on, floating, range, check and switch token.
- f7c848a: Added the Hover gallery component with `.hover-gallery`, `.hover-gallery-item` and `.hover-gallery-indicators` classes.
- c493436: Added the `.list-icon` component for lists with icon markers, with `.list-icon-inline` for entries in a row.
- 681b6eb: Added the image label component: `.img-labeled` and `.img-label` pin a short text or an icon to a corner of an image.
- 03e2775: Updated `<kbd>` to a compact key cap and added `.kbd-group` and `--tblr-kbd-*` variables for keyboard shortcuts.
- a845ab0: Added the maps page demos on MapLibre instead of Mapbox GL and Google Maps, and the Map blocks page with seven blocks such as a store locator.
- a845ab0: Added the `MapView` component in `tabler-map.js` on MapLibre GL JS 6: `data-bs-toggle="map"` makes a themed map with markers, popups, routes and a globe.
- d6cfffb: Added the `.mockup-browser` component that frames a screenshot or any content in a browser window with an address bar.
- 6c46d55: Added `NavOverflow` component that moves nav items that do not fit into a More dropdown, with a `.nav-overflow` wrapper.
- 3f3aae9: Added the `NumberInput` component, a `.number-input` quantity input with buttons, bounds, hold-to-repeat and keyboard support.
- 744f9fe: Added the `.text-shimmer` class that sweeps a highlight across a label, with an optional `.text-shimmer-loader` spinner.
- 8ab6441: Added the `VectorMap` plugin: an SVG world map with values, color scales, a legend, markers, lines, selection, tooltips and zoom.

### Patch Changes

- 964eb7c: Added `dateFormat` patterns such as `iso` or `DD.MM.YYYY` and a `boundInput` option for ISO form values to `Datepicker`.
- 725e45d: Added the `weekNumbers` option to `Datepicker` to show the week number in front of each row.
- d07533c: Updated the 1.7 upgrade guide with the visual changes, the Shape menu entry, `combined` navbar position, flag aliases and `--tblr-kbd-*` variables.
- 0647af1: Added the `--tblr-fill-*` tokens and `.bg-fill-*` utilities, used by badges, avatars, code, progress and range tracks and the hover background.
- 8f00eab: Added `--tblr-form-check-*` and `--tblr-form-switch-*` variables, with shared `--tblr-control-checked-bg` and disabled tokens on `:root`.
- 8f00eab: Added `--tblr-control-*` variables to `.form-control` and `.form-select`; sizes and the file button now follow them.
- bb60211: Updated `.form-switch` with a filled gray off track, a white knob with an even gap and a new `$form-switch-bg` variable.
- ba4e87a: Added `.icon-inline` to icons that sit in a line of text in the demo cards, preview pages and docs examples.
- 68da446: Updated the flags plugin to Tabler Flags: 304 flags at a 5:4 ratio, 50 new like `.flag-country-nato`, old codes kept as aliases.
- 8f00eab: Added `--tblr-input-group-addon-*`, `--tblr-form-floating-*` and `--tblr-range-*` variables to input groups, floating labels and range inputs.
- 9d837ea: Fixed `.input-icon` icons off-center in small and large inputs and selects: the addon follows the control size.
- 69c1114: Added item slots, `.list-group-sm` and `.list-group-lg` sizes, selectable and nested items to the list group.
- 5cbc443: Added a `mist` gray palette for `data-bs-theme-base` and removed the hidden `pink` base from `tabler-themes.css`.
- 00746f2: Added `.input-icon` support for Tom Select: a leading icon no longer overlaps the selected value.
- ed41f04: Updated the promo top banner to load only on production deploys, not on branch previews.
- b1aac09: Updated Tabler Illustrations to v1.18.0 with 11 new illustrations.
- 8dc1ffe: Updated Tabler Icons to v3.49.0.

## 1.6.1

### Patch Changes

- 4f471dd: Fixed `Datepicker` failing with `data-bs-display-months-count` on Vanilla Calendar Pro 3.4 by registering its extensions.
- 3ab97bc: Updated the hero image on the docs homepage with a new dashboard graphic for light and dark mode.
- 3ab97bc: Updated the table of contents rail on docs pages to a fixed `13rem` width.
- d104e78: Fixed Confetti ignoring the trigger's `data-bs-*` options when `data-bs-target` points elsewhere.
- 01857d2: Fixed `Sparkline` wiping author content when empty or disposed, keeping stale tween attributes and skipping single-value lines.
- 6c1d546: Removed JS string evaluation from `Chart` axis formatters in `charts.json` and the `extraJs` prop from `Signature`.
- 4b02b6a: Fixed `new Tooltip()`, `new Popover()` and `new Dropdown()` on auto-initialised elements ignoring options and doubling listeners.
- 0fdf1b7: Updated the 1.6 upgrade guide with the swapped `$table-sort-asc-bg-image` and `$table-sort-desc-bg-image` variables.

## 1.6.0

### Minor Changes

- 0e2faa0: Added a `Clipboard` copy button built on the browser API; `dist/libs/clipboard` is deprecated.
- e63fe34: Added a `Confetti` component with `data-bs-toggle="confetti"`, a demo page and docs.
- 8ceb56b: Added an agent skill under `/.well-known/agent-skills/` and an `ai-catalog.json` manifest to the docs.
- 8ae47ae: Added a CSS variables section to component docs pages, replacing the hand-written SCSS variables sections.
- 7bfeb12: Added a Sortable docs page covering `data-sortable`, the drag styles and the `Sortable` component.
- be30919: Updated `.legend` into a legend item with `.legend-dot`, `.legend-value`, `.legend-off` and `.legend-list`, plus a `Legend` component.
- a744b84: Added the `OtpInput` component with grouped slots, masking, and validation states.
- a9efcc2: Added the Signal component (`.signal`): stepped bars that show a level such as priority, with a `Signal.astro` wrapper.
- 5d5be36: Added `Sparkline` component: inline SVG line, bar and circle charts from `data-bs-values`, with size classes and signed bars.
- 9669c0a: Added a `Strength` password meter with a segmented bar, configurable scoring and `change.bs.strength`.
- 6bd3fff: Added the upgrade guide for Tabler 1.6 and moved the upgrade guides to `/ui/getting-started/upgrade/` with one page per release.

### Patch Changes

- b295d84: Fixed `.accordion-button-toggle-plus` with sprite icons by rotating the plus into a close icon instead of hiding a path.
- 72a95d8: Fixed `.alert` layout so headings, descriptions, lists and buttons align and stack correctly.
- eda6503: Updated the preview navbar Sponsor button and the docs sidebar Illustrations card to an All Package link and card.
- a13ebc3: Added `Autosize` component to `tabler.js`, with `update()` and `dispose()` methods.
- 62408b8: Added a dependency-free `Autosize` component that fires `resized.bs.autosize`; `dist/libs/autosize` is deprecated.
- 038000f: Added the `--tblr-btn-input-*` control scale on `:root` (padding, font size, line height, radius, min height per size).
- 2129b0b: Added a `check:open-source` gate and the five missing attributions, including Popper, which ships inside `tabler.js`.
- ea10f0e: Added a dependency-free `CountUp` component that respects `prefers-reduced-motion`; `dist/libs/countup.js` is deprecated.
- 118380d: Added `Datepicker` plugin built on Vanilla Calendar Pro with a `datepicker` preview page; Litepicker is deprecated.
- 0905918: Updated the default gray scale (`$gray-50`…`$gray-950`) to `neutral`; `data-bs-theme-base="gray"` keeps the 1.5 look.
- da79879: Updated accordion docs examples to use `.bg-surface` on each `.accordion-item`.
- 7bfeb12: Added relative colors, `oklch(from …)`, to the features that set the minimum browser versions on the browser support page.
- bcf5991: Added `integrity` and `crossorigin` attributes to the CDN snippets on the installation and plugin pages.
- bab8f24: Updated the class reference table in the docs to use the bordered `.docs-table` box.
- c28e848: Updated the confetti amount example to use plain `.btn` buttons instead of `.btn-outline-primary`.
- 41e2dc7: Updated markdown tables in the docs with a bordered, scrollable `.docs-table` box and a tighter header row.
- 5a735bc: Added a note to the installation docs that `tabler.js` already includes Bootstrap and must not be loaded next to it.
- 7bfeb12: Added a note to the 1.5 upgrade guide that `.text-gray-*` classes, a no-op in 1.4, now set the text color.
- 7bfeb12: Added Litepicker, `.legend` and neutral gray sections to the 1.6 upgrade guide; fixed the jsVectorMap CDN link.
- e052821: Added `--tblr-status-color-rgb`, `pre` size, `.card-options`, `.page-section-title` and `.theme-dark` to the 1.6 upgrade guide.
- 364ccf8: Fixed keyboard access and accessible names across preview pages, `Alert`, `Avatar`, `Rating`, `Tag` and `Wysiwyg` components.
- 9268348: Fixed the missing icon spacing in the "Alerts with icons" example on the alert docs page.
- 86ac4f1: Fixed the unreadable "5" badge in the avatar status docs example by adding `text-gray-100`.
- 6f96282: Fixed the "Card on a background pattern" docs example so the preview shows the `.bg-pattern-diagonal` background.
- 084d202: Fixed docs breadcrumbs, unresolved `site` expressions in the `.md` mirrors and the missing `play` and `rss` icons.
- 127c56b: Fixed the empty gutter to the right of the navbar on non-scrolling pages by dropping `scrollbar-gutter: stable` from `html`.
- 0d39308: Fixed heading order, form `autocomplete` and accessible names on preview pages, `Alert`, `Button`, `Dropzone` and `Avatar`.
- 8636174: Fixed `Trending` signs, ApexCharts 7 legend markers, marketing asset paths, `pageLibs` checks and the notifications close button.
- 2b44251: Added the `.flag-country-yt` flag for Mayotte.
- 57e213b: Updated `.form-hint` to Bootstrap's `.form-text`, with `.form-hint` kept as a deprecated alias.
- cc7afaf: Fixed a disabled off `.form-switch` looking the same as an enabled one by filling its track and darkening the knob.
- a984752: Added `.legend-lg`, `.legend-unit` and `.legend-list-divided` for large legend items with a big value and a unit.
- 7e7b2ce: Added `.navbar-floating` and the `data-bs-navbar-style="floating"` theme setting for a navbar and sidebar with a `0.5rem` gap.
- 7e7b2ce: Added `.offcanvas-floating` and the `data-bs-offcanvas-style="floating"` theme setting for an offcanvas with a `0.5rem` gap.
- 0fe02b3: Updated color mixing to `color-mix(in oklab)`; the `--tblr-*-rgb` variables are deprecated and stay until 2.0.
- a984752: Added `.page-section-title` and `.page-section-description` classes for section headings inside the page body.
- 107e493: Updated the palette to `oklch()` and masked the check, switch, toggler and carousel icons; `tabler` JS namespace is deprecated.
- add68b2: Fixed the missing promo top banner on docs.tabler.io and preview.tabler.io by restoring the `banner.js` script.
- 0776b88: Added a `switch-icon-loading` state and a cancelable `toggle.bs.switch-icon` event with `event.wait(promise)` for async toggles.
- bd5c010: Added `SwitchIcon`, `CountUp`, `InputMask` and `Sortable` components to `tabler.js`.

## 1.5.1

### Patch Changes

- ac001f8: Updated `astro` to 7.3.1 and `@astrojs/vercel` to 11.0.10, and stopped installing optional peers such as `next`.
- 8fc079d: Added the color palette, flags, payments and social icons tables to the docs `.md` mirrors via a new `MarkdownSource` component.
- 57a29eb: Fixed the docs "On this page" list running past the viewport; the sticky rail now scrolls on its own.

## 1.5.0

### Minor Changes

- 4a97921: Added `Accordion` documentation page with usage variants and Bootstrap `collapse` behavior examples.
- f5f75d4: Added a Printing docs page covering `d-print-*` utilities and the `media-print` mixin.
- 09d419a: Added a `charts-advanced` page and docs for two y-axes, chart annotations, a zoom brush and synced chart groups.
- 3277fa0: Added `Astro` icons library documentation page for the new `@tabler/icons-astro` package.
- d8956a0: Updated the `preview` and `docs` packages to build with Astro instead of Eleventy.
- 73f7c2a: Added `Accept: text/markdown` content negotiation for docs pages, with q-value parsing and `406` responses.
- 9dd26fd: Added an Accessibility section to every UI documentation page.
- d2c1271: Added a Background blur page, gray utilities on the colors page and a language selector section on the navbars page.
- 135f38d: Added `Info`, `Tip`, `Warning`, `Danger` and `Note` callouts, usable in any MDX page, with a reference page under Resources.
- 9dd26fd: Added installation and usage sections to the chart and countup pages, covering the `.chart-*` size classes and sparklines.
- 9dd26fd: Added a class reference table to every component page, from the new `classnames` front matter.
- 6e6084a: Added docs pages for the Datepicker and Tom Select form plugins, `form-datepicker` and `form-select-tomselect`.
- 9dd26fd: Updated the docs layout: elevated article panel, rounded sidebar navigation, "On this page" rail and restyled prev/next links.
- 9dd26fd: Listed every component class in `llms.txt`, from the `classnames` front matter.
- 73f7c2a: Added a `llms-full.txt` page with all docs in one file, `Content-Signal` in robots.txt and markdown `Link` alternate headers.
- 9dd26fd: Added a source link and a copy-as-markdown button, and moved the class reference to the end of the page.
- 9dd26fd: Added `classnames` to the social icons and flags pages.
- 9dd26fd: Rewrote the autosize, range slider, WYSIWYG and dropzone plugin pages with installation, usage and accessibility sections.
- 9dd26fd: Expanded the social icons, payments, vector map, inline player, PDF, EPS, illustrations preview and references pages.
- 9dd26fd: Documented `avatar-square`, `mention`, `offcanvas-narrow`, `btn-floating`, `card-cover`, `td-truncate` and other variants.
- 4f6e99b: Added a folded sidebar (`navbar-folded`, `navbar-folded-hover`) with flyout submenus, a pin toggle and a light `16rem` sidebar by default.
- 416ca63: Added framework integration guides for Laravel, React, Next.js, Vue, Angular, Nuxt, Symfony, Django, Rails, SvelteKit, and Astro.
- 1adeb68: Added a Docs for LLMs page explaining `llms.txt` and the `.md` page mirrors, with a sidebar link.
- 09d419a: Added radar, polar area, treemap, timeline, box plot, bubble and funnel chart types to the charts preview and docs.
- f35aab3: Added a Tabler Payments docs section with `@tabler/payments-*` package pages for React, Vue, Preact and Astro.
- 9dd26fd: Removed the EPS icons page, since `@tabler/icons-eps` is no longer maintained.
- fb3d7dc: Added an RTL support docs page covering the `dir="rtl"` attribute, the published `*.rtl.css` builds, how rtlcss generates them, and which utility classes are direction-aware.
- 4f6e99b: Added `nav-section-title` group labels to the vertical sidebar, shown as short separators in the folded state.
- 4f6e99b: Added a `navbar-footer` sidebar zone with a user block; the sidebar nav scrolls between the pinned brand and footer.
- bd4e381: Added `Star Rating` documentation page with static and interactive rating examples based on existing classes.
- 8af57f9: Added `Tag` documentation page with examples for icon, media, badge, checkbox, and list usage.
- 7b64726: Added a Theme base colors page documenting the five `data-bs-theme-base` gray palettes in `tabler-themes.css`.
- f4c514a: Added an `Upgrade to 1.5` page with the breaking changes, renamed classes and Sass updates from 1.4.

### Patch Changes

- 1effe22: Fixed the skip link to appear on focus and added missing `<main>` and labelled `<nav>` landmarks.
- 2a06640: Added `added-in` badges to Card gradient, Progress steps and new getting-started guides; fixed background patterns' version.
- 1adb710: Added `action` and `link` examples to the important alerts in the alerts preview and docs pages.
- 09d419a: Documented the ApexCharts dual license, which applies to the copy shipped in `dist/libs`, in the readme and chart docs.
- 100a37b: Added background pattern utilities and documentation, including updated preview demos.
- 46da1f7: Updated background patterns documentation with missing pattern variants, transparent utility usage, and size coverage.
- ffe3489: Updated `.badges-list` to `.badge-list` and `.tags-list` to `.tag-list`, keeping the old names as deprecated aliases.
- e1ecd39: Updated the supported browser baseline to what the CSS needs: Chrome 123, Firefox 128, Safari 17.5.
- 09d419a: Added a `--tblr-chart-1` … `--tblr-chart-5` palette and wired ApexCharts theme tokens, so every chart follows the color mode.
- 1ec82d0: Updated the contributing guide, README and Docker setup for the Astro-based development toolchain.
- 8704725: Updated preview and docs examples to the unified demo component props: `variant`, `color`, `size`, `ariaLabel`.
- 38df58d: Added the `not-found` illustration and a search button to the docs 404 page.
- 9dd26fd: Documented card status, progress, actions, subtitle, surfaces, scrollable body, tables, links and overlays.
- 9dd26fd: Fixed highlighted code blocks using hardcoded colors instead of the Tabler surface tokens.
- 9dd26fd: Fixed the copy button in docs examples to be a `button` with an accessible name.
- 684f40e: Updated the documentation to explain font sizing and system color CSS variables.
- 9dd26fd: Fixed docs example code blocks gluing inline elements like `<label>` and `<input>` onto one line.
- 9dd26fd: Added a `dark` background option to the docs `<Example>` component.
- 9dd26fd: Updated docs examples to use the `<Icon />` component and consistent Prettier formatting.
- d2c1271: Fixed duplicate ids and missing targets in the modal, offcanvas, page headers and page layouts examples.
- 9dd26fd: Fixed keyboard access in docs examples for carousel controls, disabled links, `btn-loading` and progress bars.
- 9dd26fd: Fixed install snippets pointing at urls that do not resolve on the vector map, inline player and icon pages.
- 9dd26fd: Fixed docs examples using classes that do not exist, such as `alert-facebook`, `btn-close-white`, `bg-gray`, `btn-xs`, `alert-title` and `hr-text-center`.
- 9dd26fd: Added tooltips and accessible names to the footer icon links.
- 9dd26fd: Stacked form docs examples in a column and tightened the sidebar nested menu indent.
- 9dd26fd: Moved the form pages backed by a third-party library into the Plugins section.
- 9dd26fd: Renamed form docs pages without the `form-` prefix and flattened the Illustrations and Emails sections.
- a0d84f6: Updated the How to Contribute guide with starter issues, Codespaces setup, commands and PR conventions.
- f35aab3: Added Introduction pages with quick starts and cover images to the Icons, Illustrations, Emails and Payments docs sections.
- 1ec82d0: Fixed documentation formatting issues: heading hierarchy, missing image alt texts and broken list structure across docs pages.
- 9dd26fd: Split the getting started menu group into Getting started and Resources.
- 9dd26fd: Updated the docs navbar to use `container-lg`.
- 4afc2ea: Updated the prose on 75 docs pages to plain English, shortened the page summaries and merged duplicate sections on the button and card pages.
- 9dd26fd: Moved components that need a third-party library into the Plugins section.
- 9dd26fd: Moved the Website, Preview and Support links from the docs sidebar to the top navbar.
- 9dd26fd: Restyled the related and prev/next cards, and moved prev/next below the article panel.
- 9dd26fd: Restored the `docs.scss` source for the docs styles, compiled with Sass instead of a checked-in `docs.css`.
- 9dd26fd: Fixed the search modal using the Algolia palette instead of Tabler colors, including an unreadable selected result.
- 9dd26fd: Darkened the docs sidebar links, kept rows to one line and added a visible focus ring.
- c430cfe: Updated UI component docs to singular file names and frontmatter, with redirects from plural routes.
- 826a073: Added `sitemap.xml` and `robots.txt` endpoints for the docs site and fixed docs layout title rendering outside production.
- 2f8f495: Fixed the docs header not staying sticky, and the table of contents sliding under it.
- 9dd26fd: Documented sortable headers, selectable rows, stacked mobile tables, and outline, dot and icon-only badges.
- 9dd26fd: Rewrote the timeline and datagrid pages with markup, variants and accessibility notes.
- 9dd26fd: Fixed plugin demos showing their stock styles, because library CSS loaded after `tabler-vendors.css`.
- ee4c88f: Updated `@docsearch/js` and `@docsearch/css` to v5 and kept the docs search on the keyword-only entry point.
- 1adeb68: Fixed html comments in docs code examples running into the closing tag of the element before them.
- 0f8dcb0: Updated preview and docs to use the shared `date-format`, `string-format` and `pseudo-random` helpers.
- 09d419a: Fixed chart colors in dark mode: axis lines and ticks, marker and treemap outlines, and the tooltip title.
- 09d419a: Fixed the small chart example on the chart docs page, which shared an element id with the line chart example and stayed empty.
- c547329: Fixed the `Plugins` card on the docs homepage linking to a 404 `/plugins` route instead of `/ui/plugins`.
- 1da70a7: Fixed the docs logo link name, dead example links in the navbar and offcanvas pages, and the vector map error on its plugin page.
- 9c78cf6: Fixed `.bg-gradient` conflicts that broke `from`/`via`/`to` rendering and updated the gradient docs.
- ee4c88f: Fixed docs pages with callouts falling back to their MDX source in `llms.txt` instead of the rendered examples.
- c71a321: Fixed the Sass import in the framework guides to use `@use` instead of the deprecated `@import`.
- 25f466b: Updated the icon count on the icons pages to read from `icons-info.json`, so it follows the installed version.
- 5baf073: Added 74 new payment provider icons imported from `tabler-payments` and removed 12 outdated providers like `dotpay` and `solo`.
- 70f996b: Documented the layout theme settings on the color modes and page layouts pages.
- 1adeb68: Fixed the `.md` docs mirrors showing component tags like `<Icon />` instead of the rendered html.
- f11ece4: Added `--tblr-pattern-opacity-factor` and `.bg-pattern-opacity-*` utilities for background patterns.
- 43eee38: Added `Progress Step` component documentation and cleaned up the progress steps preview markup for cleaner rendered output.
- 08cad98: Updated the `Progress Bar` documentation with new variants and full-width stacked previews.
- 1489b13: Added `.prose` alias for markdown content and updated preview/docs references and redirects.
- 09d419a: Replaced the placeholder chart data on the charts page and in the chart docs with realistic series, and titled every demo card.
- 4d04c10: Removed the unused `bootstrapLink` front matter field from `DocsLayout`, `DocsMdxLayout`, and all docs pages.
- ff24af9: Updated the default `$font-family-sans-serif` and `$font-family-monospace` to the system font stacks. Tabler no longer bundles a web font, so no font files are downloaded.
- 53f5244: Updated the `Illustration` and `Empty` components to accept only the bundled illustration names, checked at build time.
- 369322a: Updated Tabler Illustrations to v1.17.0 with 25 new illustrations.
