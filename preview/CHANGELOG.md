# @tabler/preview

## 1.9.0-next.0

### Minor Changes

- 8fa42d8: Added an accordion built on native `<details>` and `<summary>`, with a height animation and no JavaScript.
- 7fcc871: Added an AI models page with model cards, a provider picker and 57 logos in `static/ai-brands`.
- 1109087: Added `AlertDialog` with `confirm()` and `alert()`, a modal that replaces `window.confirm()` and `window.alert()`.
- a54a6ef: Added an Autosize demo page with starting height, maximum height, form reset, event, `update()` and `dispose()` examples.
- c9ec941: Added the Bento component with `.bento`, `.bento-dense` and `.bento-wide`, `.bento-tall`, `.bento-large`, `.bento-full` tiles.
- c0c50d3: Added a Breadcrumbs demo page with separator, icon, muted, long path and step examples of the `.breadcrumb` component.
- 0905ff3: Added the Card banners demo page with status, notice and promo cards, and `.card-backdrop` examples on the Cards page.
- 5ab8482: Added a card fullscreen toggle: `data-bs-toggle="card-fullscreen"`, the `.card-fullscreen` class and `CardFullscreen` plugin.
- 761fe9c: Added `.card-toggle`: a chevron button on the bottom edge of a card that shows and hides a collapsed part of it.
- df801a7: Added a Character counter demo page with label, under-field, soft limit, format and no-limit examples.
- b3ee8eb: Added a character counter for text fields: `data-bs-char-count`, the `.char-count` class and the `CharCount` plugin.
- 3d71156: Added a Color check demo page with radio, round, light, size, custom color and disabled examples of `.form-colorinput`.
- 255cecc: Added a Countup demo page with duration, start value, decimals, separator, prefix, suffix and time examples.
- 30fd153: Added Web Analytics dashboard page with traffic charts, stat tiles and ranked `TopList` cards.
- 6be3620: Added a Dividers demo page with `.hr-text` position, spaceless, card section and vertical `.vr` examples.
- 83ae0e9: Added a compact menu with actions and checkboxes to the dropdowns page.
- d4900a9: Added 12 dropdown examples and 12 open menus to the dropdowns page, and removed the repeated open menus.
- 355da2f: Added an E-commerce menu group with eleven shop pages, from the catalog and checkout to orders, customers and a store dashboard.
- c0386e5: Added a Fieldset demo page with radio, checkbox, disabled, grid and form examples, and a `box` prop on `FormGroup`.
- 8e40247: Added a Floating labels demo page with textarea, select, input group and validation examples, and a `plaintext` prop on `Input`.
- 56bc89a: Added `.form-adorn` and `.form-ghost` for inputs with icons or text, such as a currency or a unit, inside the frame.
- 68ef555: Added `.form-check-sm` for small checkboxes, radios and switches, and `size="sm"` to the `Check` component.
- c92d059: Added a Form helpers demo page with required marker, hint, label description, character counter and help popover examples.
- 689e455: Added an experimental `.form-select-custom` select built on the CSS `appearance: base-select` API.
- d0935bd: Added an Image check demo page with radio, caption, avatar, icon, logo, ratio and disabled examples of `.form-imagecheck`.
- 84bc787: Added the Image diff component with `.image-diff`, `.image-diff-before`, `.image-diff-after` and `.image-diff-resizer` classes.
- de7d902: Added a Kitchen Sink page that shows the colors, type, shapes, motion and all shared components in one place.
- e6ac4ea: Added the Combined layout demo page and a Both option in the theme settings for `data-bs-navbar-position="combined"`.
- 858890b: Added `.list-marker` for lists with CSS markers, with four icons and `.list-marker-{color}` classes.
- 7b6d781: Added the Masonry component with `.masonry` and `.masonry-item` classes for tiles of different heights in equal lanes.
- 83d1f0a: Added a Mentions demo page with avatar, app, color, count and text size examples of the `.mention` component.
- 265dbe1: Added `Lightbox` plugin (`data-bs-toggle="lightbox"`) to `tabler.js`, replacing fslightbox, and raised its size limits.
- a5ee7d8: Added a built-in `Rating` plugin with half stars, clearable and readonly modes, replacing `star-rating.js`.
- 74e15f4: Added `Typed` plugin (`data-bs-toggle="typed"`) for typewriter text, replacing typed.js; `tabler.js` size limits raised by 1 kB.
- b1e31b9: Added a theme style picker to the navbar, and Shadows, Border width and Density groups to the theme settings panel.
- 29e3e36: Added an OTP input demo page with groups, sizes, masking, validation and event examples, and a `state` prop on `OtpInput`.
- bbfac06: Added a Page headers demo page with pretitle, search, avatar, breadcrumb, bordered and section title examples.
- ee21bbe: Added a `PasswordToggle` component with `data-bs-toggle="password"` to show and hide password fields.
- bd75574: Added `Player` plugin (`data-bs-toggle="player"`) for video and audio files, YouTube and Vimeo, replacing Plyr.
- 483b487: Added a Popovers demo page with placement, trigger, HTML, help icon and link examples.
- 1ede965: Added the Rail component and the `tabler-rail.js` add-on that draw a graph of lines and nodes next to list or table rows.
- 0de2bbc: Added a Range slider demo page with fill, two handles, tooltip, ticks, value output and color examples.
- 85b3b77: Added `RangeSlider` plugin on native `.form-range` inputs with fill, two handles, tooltips and ticks, replacing noUiSlider.
- 9c411ba: Added a Ribbons demo page with position, color, text and bookmark examples of the `.ribbon` component.
- cabd1f8: Added scroll shadow examples to the cards, tables and dropdowns pages, and the Scroll shadows utilities docs page.
- 99ca058: Added a Select group demo page with icon, pill, disabled, box and grid examples of `.form-selectgroup`.
- ddf0c3f: Added an integrations settings page with connected apps, API keys and webhooks.
- ddf0c3f: Added a notification settings page with email and in-app switches for each event.
- 7da1827: Added `data-bs-segments` and `data-bs-segment-gap` options that split a circle sparkline into equal parts.
- 0067ccd: Added a Spinners demo page with spinner, loading button, animated dots, loader and dimmer examples.
- 4e2b23a: Added the `Stepper` component: a vertical or horizontal step list with numbers or `.stepper-dots`, colors and `.stepper-overflow`.
- 78bdd68: Added `.table-sticky-start` to keep the first column of a wide table visible while it scrolls sideways.
- 2ca62f7: Added `.table-sticky` to keep the table header visible while the page or the table wrapper scrolls.
- a303982: Added `.text-tabular` for digits of equal width, and used it by default in `.trending` and countup.
- 2fd896d: Added `TimeAgo` plugin (`data-bs-toggle="time-ago"`) for relative dates; minified bundle size limits raised to 70 kB.
- b3c4ae5: Added a Timelines demo page with basic, simple, colored, pending and activity feed examples of the `.timeline` component.
- 782b91e: Added a Tooltips demo page with placement, HTML, delay, icon button, link and disabled button examples.
- dedc615: Added a six-step shadow scale with `--tblr-shadow-strength`, `.shadow-{color}` and `.shadow-opacity-*` utilities.
- 90ad222: Added a Validation demo page with states, feedback, input group and form examples, and a `validation` prop on `InputGroup`.

### Patch Changes

- 8623caf: Added `Accordion`, `Timeline` and `Pricing` components, extended `Ribbon` and `Breadcrumb`, and moved the hand-written markup to them.
- 1a16c7f: Updated the 79 demo photos in `static/photos` and `photos.json` to a new AI-generated set with new file names.
- 4786e9c: Updated the product photos in `static/products` and the product names in `products.json` to a new AI-generated set.
- 5dbd3ce: Updated dismissible alerts to fade out with an ease-out curve when closed, with `$alert-transition-*` variables.
- 8623caf: Fixed the shape examples on the avatars page: avatars are round by default and `.avatar-square` makes them square.
- 8623caf: Added `iconOnly` to `Badge`, `loading` to `Avatar`, `horizontal` and label slots to `FormGroup`, and `fade` to `Carousel`.
- 8623caf: Added `href` and a default slot to `Badge`, and a `color` prop to `Subheader`.
- cfc61d8: Updated the Buttons demo page with loading, dropdown, badge, avatar, `.btn-link`, `.btn-list` and `.btn-group` examples.
- bfae918: Fixed the missing backdrop photo on the Cards and Card banners demo pages.
- 8623caf: Fixed the column widths of the card gradients page on small screens, where some cards were only 84px wide.
- 8623caf: Updated the invoices toolbar spacing and gave the sticky `ListGroupHeader` a solid background on the preview pages.
- 9423ec0: Added `autoplay` and `ends` options and a `.carousel-control-play-pause` button to Carousel.
- 8623caf: Updated the checkboxes, radios and switches on the demo pages to one `Check` component, with `role="switch"` on every switch.
- d02c880: Added `Colorpicker` plugin (`data-bs-toggle="colorpicker"`) to `tabler.js`, replacing Coloris, with `oklch()` and swatches.
- f09280b: Updated the demo pages to use the native `Combobox` plugin (`data-bs-toggle="combobox"`) instead of Tom Select.
- 8623caf: Fixed missing `aria-label` on the message, phone and email links of the contact card on the card gradients page.
- 3ba7b79: Updated the Web Analytics dashboard KPI layout and number formats, and added an `inverted` prop to `Trending`.
- 013774f: Added `Datatable` plugin (`data-bs-toggle="datatable"`) to `tabler.js` for table sort, search and pagination, replacing List.js.
- 8623caf: Updated the demo `Card` footer to use one shared `Button` for both footer variants.
- 8623caf: Updated pages from `.text-muted` to `.text-secondary`; the `muted` color name still works but is deprecated.
- 8623caf: Added dividers before destructive items in dropdown menus and turned `href="#"` menu actions into buttons on the demo pages.
- 8623caf: Removed the colon from the "Label as" heading in the label menu of the email inbox page.
- 2baa8af: Added icon, illustration, header, bordered and in-card examples to the empty `empty.html` demo page.
- 8623caf: Fixed the primary color on the illustrations page, which used the undefined `--tblr-color-primary` variable.
- de7d902: Added a `disabled` prop to `Check`, `Select`, `Datepicker`, `InputGroup`, `InputIcon` and `InputMask`.
- 8623caf: Added `aria-label`s to the toolbar radios and payment logos on the form elements page.
- 8623caf: Added missing accessible names and `aria-invalid` to form fields on the demo pages, such as the form elements page.
- 8623caf: Added missing accessible names to icon tiles, price fields and fields with an icon on the demo pages.
- 0da83dd: Added `.icon-flip-rtl` to mirror arrows and chevrons in RTL, used in pagination and buttons.
- 56bc89a: Updated `InputIcon` fields on demo pages to use the `.form-adorn` markup.
- bb50cd0: Added `tabler-fonts.css` to turn on the Inter and JetBrains Mono variable fonts from `dist/fonts`.
- 086bb4d: Updated the Interface menu of the preview to group its pages into eight categories, each with its own submenu.
- cb3870c: Fixed Mentions, Popovers, Spinners, Timelines and Tooltips showing outside the categories of the Interface menu.
- 1e85ae8: Fixed the double edge in dark mode on the map cards in `MapDeliveryTracker` and `MapLiveUsers` with `.border-0`.
- 7b6d781: Updated the "Cards Masonry" and "Email templates" pages to use `Masonry` instead of the `masonry-layout` library.
- 8623caf: Fixed the open examples on the modals page, which told screen readers that the rest of the page was inactive.
- 8623caf: Fixed the signature and email modals to match the others: a close button, a blurred backdrop and correct title headings.
- 8623caf: Added missing `aria-current` to active nav links and names to the tab panels of the pay page.
- 882d281: Fixed the Page headers page showing outside the categories of the Interface menu.
- 5edea0b: Updated Prettier to v3.10.2 and `prettier-plugin-astro` to v1.1.2, and reformatted the `.astro` files.
- 4561577: Fixed card and form spacing on the tasks list, users, progress, buttons, badges and illustrations pages and the payment card.
- 8623caf: Updated the sample navbar color, the `BodyPlaceholder` lines and the `screenshot` page shadow to use design tokens.
- 8623caf: Updated the card gradients, legend, email inbox and card actions pages to use `SmallStats` `gradient`, `CardToggle` and `ListGroupItemActions`.
- 8623caf: Updated preview pages and layouts to use the new `InlineList`, `MarkerList` and `BackgroundImage` components.
- 8623caf: Updated preview pages and marketing sections to use the new `Shape`, `ChatBubble`, `Lead` and `Callout` components and `Offcanvas`.
- 8623caf: Updated preview pages to use the new `Tracking`, `CloseButton`, `Mention`, `SocialIcon`, `LegendDot`, `TableSort` and `InputGroupLink` components.
- 8623caf: Updated the dropdowns, AI models and combobox pages to use `Dropdown` `direction`, `DropdownMenu` `scrollable` and the `indicator` slot.
- 8623caf: Updated preview pages to use the new `Button` `shape`, `Card` `link`, `ListGroup` `card`, `Progress` `separated` and `CardButton` props.
- 3cafbfc: Added `.progress-header`, `.progress-label`, `.progress-description` and `.progress-value` for the text above a progress bar.
- 8623caf: Added `label` and `labels` props to `Progress` for the text a screen reader announces for each bar.
- 59d4ff7: Removed the polar area and box plot examples from the charts preview page and the chart docs.
- d4900a9: Fixed the scrollable dropdown example losing its shadow: `scroll-shadow-y` now goes on an inner `dropdown-menu-scrollable`.
- 3a1afe8: Added a `topMargin` option to `ScrollSpy` that sets the line where a section becomes active, in `%` or `px`.
- 09d6333: Fixed cut-off text, duplicate titles, labels and the mobile divider on the settings pages, and added `aria-current` to their menu.
- 79adbc7: Fixed the `settings-plan.html` page highlighting "Settings" instead of "Settings plan" in the menu.
- c31a204: Added `Signature` plugin (`data-bs-toggle="signature"`) with undo, pen color and PNG or SVG export, replacing `signature_pad`.
- 4e2b23a: Updated `.steps` and `.step-item` to deprecated: they still work until 2.0, use `.stepper` and `.stepper-item` instead.
- 8623caf: Updated the `Steps` component with named steps, descriptions and links, and moved the hand-written steps lists to it.
- 8623caf: Fixed uneven stat card heights on the store dashboard with `.row-deck`.
- 8623caf: Updated the "Actions" buttons in the demo tables and invoices card to set `type="button"` and drop `.align-text-top`.
- 8623caf: Added names and keyboard scrolling to every demo table, and fixed the invoice that was too wide on phones.
- a303982: Updated number columns in demo tables, such as `Invoices` and the store pages, to align right with `.text-tabular`.
- 8623caf: Fixed missing `aria-pressed` on the favorite buttons of the tasks page.
- 40b629c: Added `tabler.setTheme()`, `tabler.getTheme()` and the `data-bs-theme-value` attribute to switch the color mode without a reload.
- 8623caf: Added a simple toast and a toast with an action to the toast demo and docs pages, and removed the cookie toast.
- 8ec1c8a: Added `Tour` plugin (`data-bs-toggle="tour"`) to `tabler.js` for guided page tours, replacing Driver.js.
- 43f9c21: Updated the Typography demo page with cards for headings, text utilities, underlines and `kbd` keys.
- 858890b: Updated the pricing, store and delete modal lists to use `.list-marker` and `.list-icon`.
- f862172: Updated Tabler Icons to v3.60.0.
- de7d902: Fixed the blue text area of the dark `Wysiwyg` editor and the order status that repeated the Paid badge.

## 1.8.8

### Patch Changes

- 9904d3c: Fixed the `github.svg` brand logo showing as an empty box in `.mention-app` and other background images.
- e0908d2: Fixed the marketing navbar layout and the active link, which was always "Home".
- 3b4da66: Added missing `<!-- BEGIN … -->` markers to the layouts, sidebar and page header, and removed duplicated ones.

## 1.8.7

### Patch Changes

- 5750810: Added truncated, outline, circle, size, alignment and card footer examples to the Pagination page.
- a9b1d58: Updated `ProgressDescription` to use `.fw-medium` for its label and value.

## 1.8.6

### Patch Changes

- 6ffa350: Fixed `Avatar` initials for long names, name suffixes and names that start with an emoji.
- 6ffa350: Fixed the Invoice page table overflowing the card on narrow screens.
- 02a3b72: Added the `tabler-no-banner` iframe name to hide the promo banner in embedded preview pages.
- 6ffa350: Fixed long unbroken task names overlapping the due date in the `TasksDue` card.
- 6ffa350: Fixed table cells not matching their headers on narrow screens on the Task List page.

## 1.8.5

No changes in this release.

## 1.8.4

### Patch Changes

- 9d944bf: Fixed the missing flag and payment icons on the Combobox page.
- 6780044: Fixed the small click target of `.input-group-link`: it is now at least 24px and needs no utility classes on a `button`.
- ccfdcde: Fixed the look of a disabled radio option in `.nav-segmented` and the `NavSegmented` component not disabling its input.

## 1.8.3

### Patch Changes

- 26bb38a: Updated the CRM dashboard KPI row, card headers, badges and number formats, and added an `inverted` prop to `Trending`.
- 9d79e47: Fixed the "Without copy button" text on the code block preview page to describe HTML, not an Astro prop.
- cb46ef8: Fixed the icon count in `icons-info.json` to include filled icons, not only outline ones.
- b729d57: Fixed track durations displaying 60 seconds when rounding to the next minute.
- dec04c4: Updated Tabler Icons to v3.58.0.

## 1.8.2

### Patch Changes

- f01e241: Fixed the double gap before labels in the dropdown demos, and the checkbox example in the dropdown docs that used radios.

## 1.8.1

### Patch Changes

- 25bcf43: Fixed the `navbar` theme parameter being removed from page urls sent to analytics.
- 3d23f40: Fixed the Documentation link in the Help menu and added links on the Tabler Emails and Introduction docs pages.

## 1.8.0

### Minor Changes

- e1c3e58: Added Banner component: a `.banner` strip above the navbar that stays closed with `data-bs-banner-id`.
- e1c3e58: Added the shopping cart demo page with a quantity stepper per line and an order summary.
- e1c3e58: Added Code block component: `.code-block` with a header, copy button, line numbers, highlighted lines and a max height variant.
- 9adec1e: Added a Color contrast page that shows the WCAG contrast ratio of every color pairing in light and dark mode.
- e1c3e58: Added Combobox component for `<select>` and markup, with `.combobox-toggle`, tags, search, and a demo page.
- e1c3e58: Added a delete repository modal with typed confirmation to the modals preview page.
- e1c3e58: Added a native `Dropzone` plugin (`data-bs-toggle="dropzone"`) with a file list and optional upload, replacing Dropzone.js.
- e1c3e58: Added File icon component: `.file-icon` draws a sheet with the format from `data-type` on a colored label.
- e1c3e58: Added `.grid-bento` and `.g-row-*` classes for bento grid layouts, with a demo page and docs.
- e1c3e58: Added the Inline code demo page with `code` in text colors, links, colored surfaces and alerts.
- e1c3e58: Added a native `InputMask` with number and date types, `tokens` and `data-mask-ranges`, so IMask is no longer needed.
- e1c3e58: Added Phone input component: a `type="tel"` field with a country picker built on the Combobox, with flags and dial codes.
- e1c3e58: Added stacked modals: a modal with `data-bs-stacked="true"` opens on top of the open modal instead of replacing it.
- e1c3e58: Added the `Toggler` plugin, which toggles a class or an attribute on click with `data-bs-toggle="toggler"`.
- e1c3e58: Added a weekly metrics comparison card with a change column to the tables preview page.

### Patch Changes

- e1c3e58: Updated the homepage to show a Tabler All Package banner instead of the sponsor card.
- 65ffe81: Updated `astro` to 7.4.12, `@astrojs/mdx` to 8.1.6 and `@astrojs/vercel` to 11.0.22.
- e1c3e58: Updated `pre` and `.code-block` to a light surface in light mode and removed the `.code-block` header fill and bottom margin.
- e1c3e58: Updated card headers, table headers, modal footer and other neutral backgrounds to use the `--tblr-fill-*` tokens.
- e1c3e58: Fixed the missing switch knob and check mark in the card footer examples on the cards page.
- e1c3e58: Added a Tabler Flags docs section with `@tabler/flags-*` library pages; `/ui/plugins/flags` now redirects to `/flags/css`.
- e1c3e58: Updated the navbar notifications dropdown with avatars, timestamps, unread dots, day groups and a scrollable list.
- 8bc045e: Added `Cache-Control` headers for the static files of the Vercel preview deployment (`/static`, `/dist`, `/preview`).
- e1c3e58: Removed the All Elements page (`all-elements.html`) and its menu entry from the preview.
- e1c3e58: Added `SelectAll` plugin for selectable tables and lists, and `.selection-toolbar` for bulk actions on selected rows.
- d0c2608: Updated Tabler Illustrations to v1.19.0 with 5 new illustrations.
- e1c3e58: Updated Tabler Icons to v3.55.0.

## 1.7.5

### Patch Changes

- 977102f: Fixed the Map blocks page loading `jsvectormap` instead of the `vector-map` add-on.

## 1.7.4

### Patch Changes

- 3c81e6d: Fixed the dashboard welcome card illustration to use the `Illustration` component, so it follows dark mode.

## 1.7.3

No changes in this release.

## 1.7.2

### Patch Changes

- 40a1a91: Fixed a chart tooltip crash when the `thousands` or `suffix-k` axis formatter gets an empty value.

## 1.7.1

### Patch Changes

- 76b309f: Fixed the unnamed search input in the `AdvancedTable` demo by adding an `aria-label`.
- 74f6193: Fixed the heading order on the dashboard and other preview pages so no heading level is skipped.
- 041d4e9: Added an accessible name to the split dropdown toggle and the icon-only button demos.
- 1dfe93d: Fixed the missing accessible name on the invalid state input in the form elements demo by adding `aria-label`.
- 2225064: Fixed the select all checkbox in the `Invoices` table on the tables preview page.
- ae7cd30: Added `aria-label` to the row checkboxes in the invoices, tasks and advanced table demos and the input group checkbox and radio.
- ac6615c: Fixed the page header in `DefaultLayout` so it sits inside the `<main>` landmark.
- fcf5276: Added an `ariaLabel` prop to `Pagination` and gave each pagination on a page its own name.
- 276c904: Added an `ariaLabel` prop to `Range` and named the noUiSlider handles on the form elements pages.
- ac8eb82: Fixed ApexCharts demos and Dropzone previews to respect `prefers-reduced-motion`, with a shared `prefersReducedMotion()` helper.
- 6acc5c5: Fixed unlabeled `<select>` elements on the form demo pages and added an `ariaLabel` prop to the `Select` component.
- c15dac2: Added hidden text to empty `<th>` cells in the `Table`, `AdvancedTable`, `TopDeals` and `Invoices` demos and the tour page.
- 9beef3a: Updated the demo `Toast` to use `role="status"` and `aria-live="polite"` by default, with an `urgent` prop for `alert`.
- c3ae0ed: Fixed the height of the Traffic summary chart on the dashboard page.

## 1.7.0

### Minor Changes

- ace9a4f: Added `.datagrid-horizontal` and `.datagrid-cols-{n}` classes and more datagrid examples and docs.
- f7c848a: Added the Hover gallery component with `.hover-gallery`, `.hover-gallery-item` and `.hover-gallery-indicators` classes.
- c493436: Added the `.list-icon` component for lists with icon markers, with `.list-icon-inline` for entries in a row.
- 681b6eb: Added the image label component: `.img-labeled` and `.img-label` pin a short text or an icon to a corner of an image.
- 03e2775: Updated `<kbd>` to a compact key cap and added `.kbd-group` and `--tblr-kbd-*` variables for keyboard shortcuts.
- 69c1114: Added item slots, `.list-group-sm` and `.list-group-lg` sizes, selectable and nested items to the list group.
- a845ab0: Added the maps page demos on MapLibre instead of Mapbox GL and Google Maps, and the Map blocks page with seven blocks such as a store locator.
- a845ab0: Added the `MapView` component in `tabler-map.js` on MapLibre GL JS 6: `data-bs-toggle="map"` makes a themed map with markers, popups, routes and a globe.
- d6cfffb: Added the `.mockup-browser` component that frames a screenshot or any content in a browser window with an address bar.
- 6c46d55: Added `NavOverflow` component that moves nav items that do not fit into a More dropdown, with a `.nav-overflow` wrapper.
- 3f3aae9: Added the `NumberInput` component, a `.number-input` quantity input with buttons, bounds, hold-to-repeat and keyboard support.
- 8ab6441: Added the `VectorMap` plugin: an SVG world map with values, color scales, a legend, markers, lines, selection, tooltips and zoom.

### Patch Changes

- 725e45d: Added the `weekNumbers` option to `Datepicker` to show the week number in front of each row.
- ba4e87a: Added `.icon-inline` to icons that sit in a line of text in the demo cards, preview pages and docs examples.
- 68da446: Updated the flags plugin to Tabler Flags: 304 flags at a 5:4 ratio, 50 new like `.flag-country-nato`, old codes kept as aliases.
- 64e290b: Updated the dashboard screenshot in the marketing hero and added a dark theme version.
- 744f9fe: Added the `.text-shimmer` class that sweeps a highlight across a label, with an optional `.text-shimmer-loader` spinner.
- 5cbc443: Added a `mist` gray palette for `data-bs-theme-base` and removed the hidden `pink` base from `tabler-themes.css`.
- ed41f04: Updated the promo top banner to load only on production deploys, not on branch previews.
- b1aac09: Updated Tabler Illustrations to v1.18.0 with 11 new illustrations.
- 8dc1ffe: Updated Tabler Icons to v3.49.0.

## 1.6.1

### Patch Changes

- 6c1d546: Removed JS string evaluation from `Chart` axis formatters in `charts.json` and the `extraJs` prop from `Signature`.

## 1.6.0

### Minor Changes

- 64dd529: Added new billing page with plan usage, payment method, and invoices layout.
- a984752: Updated the charts page with sections, card subtitles, `Legend` lists above charts and a semantic colors chart.
- 0e2faa0: Added a `Clipboard` copy button built on the browser API; `dist/libs/clipboard` is deprecated.
- e63fe34: Added a `Confetti` component with `data-bs-toggle="confetti"`, a demo page and docs.
- 118380d: Added `Datepicker` plugin built on Vanilla Calendar Pro with a `datepicker` preview page; Litepicker is deprecated.
- be30919: Updated `.legend` into a legend item with `.legend-dot`, `.legend-value`, `.legend-off` and `.legend-list`, plus a `Legend` component.
- a984752: Added `.legend-lg`, `.legend-unit` and `.legend-list-divided` for large legend items with a big value and a unit.
- c1786b5: Added `dialog::backdrop` styling so a native `<dialog>` uses the same backdrop as modals.
- 7e7b2ce: Added `.navbar-floating` and the `data-bs-navbar-style="floating"` theme setting for a navbar and sidebar with a `0.5rem` gap.
- 7e7b2ce: Added `.offcanvas-floating` and the `data-bs-offcanvas-style="floating"` theme setting for an offcanvas with a `0.5rem` gap.
- a744b84: Added the `OtpInput` component with grouped slots, masking, and validation states.
- a9efcc2: Added the Signal component (`.signal`): stepped bars that show a level such as priority, with a `Signal.astro` wrapper.
- bd60d5f: Added grouped Sortable demos: drag handle, table rows, kanban board, clone, multi-drag and swap.
- 5d5be36: Added `Sparkline` component: inline SVG line, bar and circle charts from `data-bs-values`, with size classes and signed bars.
- 9669c0a: Added a `Strength` password meter with a segmented bar, configurable scoring and `change.bs.strength`.
- 0776b88: Added a `switch-icon-loading` state and a cancelable `toggle.bs.switch-icon` event with `event.wait(promise)` for async toggles.
- 3f767ee: Added a System status panel with 60-day uptime history bars to the Uptime preview page.
- 3f767ee: Added ApexCharts gauge cards to the Widgets preview page.

### Patch Changes

- eda6503: Updated the preview navbar Sponsor button and the docs sidebar Illustrations card to an All Package link and card.
- a13ebc3: Added `Autosize` component to `tabler.js`, with `update()` and `dispose()` methods.
- 4676d12: Fixed `CardTitle` text color on `CardBackgroundIcon` for readability.
- 7bfeb12: Added a Sortable docs page covering `data-sortable`, the drag styles and the `Sortable` component.
- 364ccf8: Fixed keyboard access and accessible names across preview pages, `Alert`, `Avatar`, `Rating`, `Tag` and `Wysiwyg` components.
- 3f767ee: Fixed the "Card with code" widget rendering its code as plain text instead of a `pre` block.
- 084d202: Fixed docs breadcrumbs, unresolved `site` expressions in the `.md` mirrors and the missing `play` and `rss` icons.
- 084d202: Fixed `robots.txt`, minified assets in `BaseLayout`, the marketing menu link and the `markdown.html` redirect in the preview.
- 0d39308: Fixed heading order, form `autocomplete` and accessible names on preview pages, `Alert`, `Button`, `Dropzone` and `Avatar`.
- 8636174: Fixed `Trending` signs, ApexCharts 7 legend markers, marketing asset paths, `pageLibs` checks and the notifications close button.
- 9268348: Fixed the actions dropdown in the tables and invoices demos being cut off by `.table-responsive`.
- 2b44251: Added the `.flag-country-yt` flag for Mayotte.
- 57e213b: Updated `.form-hint` to Bootstrap's `.form-text`, with `.form-hint` kept as a deprecated alias.
- 4cfa9f3: Removed the hardcoded Google Maps and Mapbox keys; map demos now read `GOOGLE_MAPS_KEY` and `MAPBOX_KEY` from the environment.
- bf576f1: Fixed page modals leaking between pages and made the change-password and confirm-delete modal scripts plain inline JS.
- 1dbabb5: Fixed a dev-server `ENOENT` race: preview's `watch:css` now writes to `tmp-assets/css` and `copy-assets` syncs it into `public/`.
- add68b2: Fixed the missing promo top banner on docs.tabler.io and preview.tabler.io by restoring the `banner.js` script.
- f06de8a: Updated Tabler Icons to v3.48.0.

## 1.5.1

### Patch Changes

- 4ddc9e9: Updated the avatar list and brand card descriptions on the avatars preview page.
- ac001f8: Updated `astro` to 7.3.1 and `@astrojs/vercel` to 11.0.10, and stopped installing optional peers such as `next`.
- 2f37632: Removed the `playground` and `playground-*` scratch pages from the preview build and the repository.
- d9ed942: Fixed the unstyled message list on the `email-inbox` page: a hoverable list group with label dots, dates and row actions.
- 9efa76a: Fixed the footer on `preview.tabler.io` to show the version link instead of the `Generated` build stamp.
- b4b10f9: Fixed the preview icons page to render all icons in production builds, keeping the 20-icon limit only for the dev server.
- 99b318c: Updated the preview card descriptions to name CSS classes and markup instead of Astro component props.

## 1.5.0

### Minor Changes

- 09d419a: Added a `charts-advanced` page and docs for two y-axes, chart annotations, a zoom brush and synced chart groups.
- 5e119d4: Added Pay page with dedicated layout, navigation link, and card/PayPal payment form.
- d8956a0: Updated the `preview` and `docs` packages to build with Astro instead of Eleventy.
- 100a37b: Added background pattern utilities and documentation, including updated preview demos.
- ec94693: Added new `card-gradients` page showcasing various gradient card styles and components.
- b0fa655: Added Change Password modal with a strength indicator, confirm validation and show/hide toggles.
- ad22d04: Added a color palette to the signature pad component for selecting the pen color.
- b0fa655: Added Confirm Delete modal with a warning icon and a checkbox that enables the delete button.
- 62178f8: Added new `dashboard-crm` page with reusable CRM cards.
- 4ce08ca: Added new Crypto Dashboard page with cryptocurrency portfolio overview, market data, and order history.
- 118ca4b: Updated the demo pages to show their title and description in the page header, with `pageHeader` falling back to `title`.
- b0fa655: Added Edit Profile modal with avatar upload, personal information fields, social links, and date of birth.
- 4f6e99b: Added a folded sidebar (`navbar-folded`, `navbar-folded-hover`) with flyout submenus, a pin toggle and a light `16rem` sidebar by default.
- 8d8727f: Added language selector dropdown to navbar with flag indicators for multilingual support.
- 70f996b: Added layout options to the theme settings panel and removed the dead demo script and the `layout-combo` page.
- 4ce08ca: Updated the page-menu structure for dashboards and reorganized the navigation menu.
- 4ce08ca: Updated the navbar-side component and reorganized its apps, language, notifications and user sections.
- 09d419a: Added radar, polar area, treemap, timeline, box plot, bubble and funnel chart types to the charts preview and docs.
- b0fa655: Added New Task modal with fields for task name, description, assigned user, priority, due date, and category tags.
- 9c5d729: Added new onboarding page with progress indicator and navigation layout.
- 118ca4b: Removed the `actions` preset prop from `DefaultLayout`; pages now fill a `page-header-actions` slot instead.
- cc298a6: Added a `PageTitle` component and used it with `CardSubtitle` in place of raw `.page-title` and `.card-subtitle` markup.
- 9c5d729: Added Progress Background component with text labels and value display.
- 9c5d729: Added Progress Steps component for step-by-step navigation indicators.
- 5363668: Added the missing Prose demo page, linked from the menu but not previously built.
- 4f6e99b: Added `nav-section-title` group labels to the vertical sidebar, shown as short separators in the folded state.
- 4f6e99b: Added a `navbar-footer` sidebar zone with a user block; the sidebar nav scrolls between the pinned brand and footer.
- 83ec6f8: Added Tour demo page using Driver.js for product tours and onboarding guides.
- d7cbe87: Added `color` and `vertical` props to the `Steps` component and used it on the steps preview page.
- 09d419a: Added a straight `line` chart demo and set `stroke-curve` to straight on the line and area demos, so the spline ones differ.
- 99b9ea4: Added a Task List page with tasks grouped by status and a modal for adding new tasks.
- 7556ae2: Added an `auto` color mode to theme settings with system `prefers-color-scheme` support.
- e3d86c5: Updated `apexcharts` from `3.54.1` to `7.0.0` and added `--chart-{id}-color-{index}` variables.

### Patch Changes

- 1effe22: Fixed keyboard access by turning JavaScript-only `<a href="#">` controls into real `<button>` elements.
- 1effe22: Added missing ARIA roles and states to `Pagination`, `NavSegmented`, `Accordion`, `Steps`, tabs, `Modal`, `Offcanvas` and `CarouselCard`.
- 1effe22: Added `aria-label` to the `Datepicker` navigation buttons and made the `Dropzone` upload area keyboard-operable.
- 1effe22: Added `<fieldset>` and `<legend>` around radio and checkbox groups so screen readers announce the group purpose.
- 1effe22: Fixed form accessibility with matching `for`/`id` labels, `aria-invalid`, `aria-describedby` and `autocomplete` tokens.
- 1effe22: Fixed the skip link to appear on focus and added missing `<main>` and labelled `<nav>` landmarks.
- 1effe22: Added a `label` prop to `Flag`, `Payment`, `StatusDot`, `Trending` and `Avatar` status badges for screen readers.
- 0fd35c3: Updated the `active-users-2` card chart to use `chart-id="active-users-2"` with `height="11"` for a more compact layout.
- 1adb710: Added `action` and `link` examples to the important alerts in the alerts preview and docs pages.
- ffe3489: Updated `.badges-list` to `.badge-list` and `.tags-list` to `.tag-list`, keeping the old names as deprecated aliases.
- 8704725: Fixed root-absolute `Button` hrefs in demos, so error-page links work in the downloadable package.
- da11f08: Added a short description and a docs link to each card on the Buttons demo page, grouped into Styles and Colors.
- 118ca4b: Fixed heading order by making `CardTitle` and `CardHeader` render `h2`, so cards no longer skip a level under the page `h1`.
- 632b69f: Updated the changelog page to redirect to tabler.io/changelog instead of rendering `CHANGELOG.md`.
- 09d419a: Added a `--tblr-chart-1` … `--tblr-chart-5` palette and wired ApexCharts theme tokens, so every chart follows the color mode.
- 09d419a: Removed dead chart options (`groups`, `spline`, `fill`, `debug`, `remove-padding`, `show-labels`) from `charts.json`.
- 4ce08ca: Added `crypto-markets.json` and `crypto-orders.json` data files for the crypto dashboard.
- 70f996b: Unified the Customize entry: the navbar and the sidebar use the same `.navbar-side` button with the `brush` icon.
- b3e873a: Fixed the `value` key in `selects.json` not preselecting options in the demo selects on the modals and form elements pages.
- 8704725: Updated preview and docs examples to the unified demo component props: `variant`, `color`, `size`, `ariaLabel`.
- 0f8dcb0: Updated preview and docs to use the shared `date-format`, `string-format` and `pseudo-random` helpers.
- 09d419a: Fixed the combination chart demo so it mixes columns and lines instead of drawing plain bars.
- 09d419a: Fixed chart colors in dark mode: axis lines and ticks, marker and treemap outlines, and the tooltip title.
- 3cca8bf: Fixed task cards not showing their due date and removed dead props and classes such as `fluidSearch` and `text-*-lt-fg`.
- 3f1ad9d: Fixed the navbar not highlighting the active page for nested, RTL and settings pages.
- f2004da: Fixed payment icons on the all-elements page by rendering separate light and dark variants.
- 9dd26fd: Removed the non-existent `mt` class from the placeholder card.
- 1da70a7: Fixed the marketing footer layout, timeline social icons, missing `alt` and `aria-label` attributes and invalid nesting in demos.
- f2004da: Fixed the ribbon example background on the all-elements page to use `var(--tblr-bg-surface-secondary)`.
- 1adb710: Fixed the sign-in cover page in dark mode by replacing `bg-white` with `bg-surface`.
- c7e895b: Updated the footer to show the version link everywhere and the `Generated` timestamp only on preview builds.
- ac87b76: Updated preview templates to replace deprecated `font-weight-*` classes with Bootstrap-compatible `fw-*` utility classes.
- 8704725: Fixed icon-only demo buttons rendering a generic `aria-label="Button"` instead of a real label.
- 25f466b: Updated the icon count on the icons pages to read from `icons-info.json`, so it follows the installed version.
- 8f86f1f: Restored the `import-icons` and `import-illustrations` scripts.
- 5baf073: Added 74 new payment provider icons imported from `tabler-payments` and removed 12 outdated providers like `dotpay` and `solo`.
- 5363668: Made Interface demo pages consistent with the Buttons page: card subtitles, one docs link, responsive grids.
- 5e119d4: Added `bg-blur` utility and increased `container-tight` width for layout flexibility.
- 8704725: Updated the marketing CTA `Learn more` button to the `.btn-ghost` style.
- 70f996b: Removed `aria-current="page"` from menu groups, so only the link to the current page carries it.
- 7cadbb8: Updated `New` badges in `menu.json` to mark only pages added since 1.4, and dropped them from older pages.
- 8947d7c: Updated the activity feed messages in `activity.json` and the activity preview page.
- 863884e: Added `DocsLink` to the header of 20 more demo pages, including Cards, Charts, Tables and Typography.
- b90554b: Moved the `import:icons` and `import:illustrations` scripts to the repository root, next to `import:payments`.
- f11ece4: Added `--tblr-pattern-opacity-factor` and `.bg-pattern-opacity-*` utilities for background patterns.
- f35aab3: Added a Tabler Payments docs section with `@tabler/payments-*` package pages for React, Vue, Preact and Astro.
- 38df58d: Added the `500` illustration to the preview 500 error page.
- d2c1271: Removed classes that no stylesheet defines from demo markup and added the onboarding and settings plan pages to the menu.
- 118ca4b: Added a `meta` description tag, filled from the page `description` prop.
- 7305d84: Fixed Vercel deployment to serve `error-404.html` as the custom 404 page.
- 43eee38: Added `Progress Step` component documentation and cleaned up the progress steps preview markup for cleaner rendered output.
- 1489b13: Added `.prose` alias for markdown content and updated preview/docs references and redirects.
- 09d419a: Replaced the placeholder chart data on the charts page and in the chart docs with realistic series, and titled every demo card.
- bea97f8: Removed `@hotwired/turbo` integration, including `.turbo-progress-bar` styles and the Turbo loader preview demo.
- da11f08: Replaced lorem ipsum with unique placeholder text on the Scroll spy demo page and fixed its menu highlight.
- 70f996b: Added a Customize entry to the sidebar footer that opens the theme settings panel.
- 70f996b: The sidebar now always renders the user block, so the vertical layout keeps the profile menu on every page.
- 552cf1f: Removed the `<lastmod>` element from `sitemap.xml`, which carried the build time instead of a content date.
- da11f08: Reorganized the Star Ratings demo page into Basic/Icons/Sizes and Colors cards with short descriptions.
- ff24af9: Updated the default `$font-family-sans-serif` and `$font-family-monospace` to the system font stacks. Tabler no longer bundles a web font, so no font files are downloaded.
- 70f996b: Redesigned the theme settings panel with an illustrated intro, color scheme presets and thumbnail tiles for most settings.
- 9c5d729: Updated trending component to use `arrow-up`/`arrow-down` instead of `trending-up`/`trending-down`.
- bd35fd3: Fixed responsive layouts on the Form Elements page.
- 53f5244: Updated the `Illustration` and `Empty` components to accept only the bundled illustration names, checked at build time.
- ee4c88f: Updated `@tabler/icons` to v3.46.0.
- 369322a: Updated Tabler Illustrations to v1.17.0 with 25 new illustrations.
- c707018: Added an All Elements page showing every UI component and Bootstrap element.
