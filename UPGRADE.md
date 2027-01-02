# Upgrading Tabler

## Upgrading to Tabler 2.0

Tabler 2.0 adopts Bootstrap v6's architecture while keeping the Bootstrap v5 class
names and public API, with the exceptions listed below. The full guide is written phase by phase on `v2-dev` and will
move into the documentation before the release. The plan and the per-phase breaking
changes live in [`BOOTSTRAP-V6-MIGRATION.md`](BOOTSTRAP-V6-MIGRATION.md).

### Browser support

The minimum versions of Chrome, Edge and Safari are now the ones of Bootstrap 6. Firefox moves to 151, the first version with style queries, which the navbar uses. Opera and Samsung Internet move to the first releases built on Chromium 138 or later.

| Browser | 1.x | 2.0 |
| --- | --- | --- |
| Chrome, Edge | 123 | 138 |
| Firefox | 128 | 151 |
| Safari, iOS Safari | 17.5 | 26 |
| Opera | 109 | 122 |
| Samsung Internet | 27 | 30 |

### Navbar

`.navbar-expand-*` now sets the `--tblr-navbar-expanded` custom property, and the rules of the expanded and of the collapsed navbar read it with a style query. The markup and the class names do not change.

A navbar inside another navbar now follows its own `navbar-expand` class. Before, the rules of the outer navbar also applied inside. Give both the same class if they have to expand together.

### Removed classes

| Removed | Use instead |
| --- | --- |
| `.badge-outline` | A soft `.badge` with a theme class and `.theme-subtle`, for example `<span class="badge theme-secondary theme-subtle">`. It duplicated the soft variant without a role of its own. |
| `.btn-ghost` | A plain `.btn`, or `.btn.btn-action` for a button with only an icon. |
| `.btn-ghost-{color}` | `.btn-text` with a `.theme-{color}` class, for example `<button class="btn btn-text theme-danger">`. |
| `.bg-{color}-lt` | `.theme-{color}` with `.theme-subtle` on the same element. `.bg-dark-lt` and `.bg-muted-lt` become `.theme-secondary .theme-subtle`, and `.bg-white-lt` becomes `.bg-white .bg-opacity-10 .fg-white`. |
| `.stepper-{color}-lt` | `.theme-{color}` with `.stepper-subtle` on the `.stepper`. |
| `.steps-{color}-lt` | No replacement on `.steps`, which is deprecated. Move to `.stepper .theme-{color} .stepper-subtle`. |
| `.banner-lt` | `.banner-subtle` |

```diff
- <span class="badge badge-outline text-secondary">Label</span>
+ <span class="badge theme-secondary theme-subtle">Label</span>
```

### Toggle buttons

`.btn-check` can now go on the label, with the input inside it, as in Bootstrap 6. The old form, `.btn-check` on the input followed by a `.btn` label, still works and looks the same. Nothing has to change.

```diff
- <input type="checkbox" class="btn-check" id="option-1" autocomplete="off">
- <label class="btn" for="option-1">Option</label>
+ <label class="btn btn-check">
+   <input type="checkbox" autocomplete="off">
+   Option
+ </label>
```

### Dark mode class

`.theme-dark` no longer turns on dark mode. Bootstrap 6 uses the `.theme-*` names for color roles, so the class would clash with them. Use the `data-bs-theme="dark"` attribute, on `<html>` for the whole page or on one element for a section.

| Removed | Use instead |
| --- | --- |
| `.theme-dark` | `data-bs-theme="dark"` |
| `.carousel.theme-dark` | `.carousel-dark`, or `data-bs-theme="dark"` on the carousel |

```diff
- <html class="theme-dark">
+ <html data-bs-theme="dark">
```

```diff
- <div class="card theme-dark">
+ <div class="card" data-bs-theme="dark">
```

If your own CSS or JavaScript uses the class, change it too:

```diff
- .theme-dark .my-widget {
+ [data-bs-theme='dark'] .my-widget {
```

```diff
- document.documentElement.classList.toggle('theme-dark', isDark)
+ document.documentElement.setAttribute('data-bs-theme', isDark ? 'dark' : 'light')
```

`.hide-theme-dark` and `.hide-theme-light` keep their names and follow the attribute.

### Accordion

The accordion is now built on the native `<details>` and `<summary>` elements. It no longer uses Collapse, so it works without JavaScript.

| Changed | Use instead |
| --- | --- |
| `<div class="accordion-item">` | `<details class="accordion-item">`. Add `open` to the item that starts open. |
| `.accordion-header` with a `<button class="accordion-button">` | `<summary class="accordion-header">` as the first child of the item. `.accordion-button` is removed. |
| `.accordion-collapse.collapse` | Removed. Put `.accordion-body` right after the summary. |
| `.collapsed` on the button, `.show` on the panel | The `open` attribute of the item. |
| `data-bs-parent` | The same `name` attribute on every item of the group. |
| `data-bs-toggle`, `data-bs-target`, `aria-expanded`, `aria-controls` | Removed. The browser handles them. |
| `show.bs.collapse`, `shown.bs.collapse`, `hide.bs.collapse`, `hidden.bs.collapse` | The native `toggle` event of the item. |
| `.accordion-button-toggle` | `.accordion-icon`. The old name works until 3.0. |
| `.accordion-tabs` | `.accordion-gap`. The old name works until 3.0. |
| `--tblr-accordion-btn-toggle-width` | `--tblr-accordion-btn-icon-width`. The old name works until 3.0. |
| `--tblr-accordion-gap` on an accordion without `.accordion-tabs` | Add `.accordion-gap`. The space shows only with this class. |
| `--tblr-accordion-header-gap`, `$accordion-header-gap` | Removed. `--tblr-accordion-btn-gap` sets the gap inside the header. |
| `$accordion-btn-toggle-width` | `$accordion-btn-icon-width` |
| `$accordion-button-font-size`, `$accordion-button-line-height`, `$accordion-button-bg` | `$accordion-btn-font-size`, `$accordion-btn-line-height`, `$accordion-btn-bg` |
| `$accordion-button-padding-y` | `$accordion-padding-y`, or `--tblr-accordion-btn-padding-y` for the header only. |
| `$accordion-body-padding-x`, `$accordion-body-padding-y` | `$accordion-padding-x` and `$accordion-padding-y`, or `--tblr-accordion-body-padding-x` and `-y` for the body only. |
| `$accordion-button-active-color` | `--tblr-accordion-active-color` |
| `$accordion-inner-border-radius` | Removed. It follows `$accordion-border-radius`. |
| `$accordion-tabs-gap` | `$accordion-gap` |
| `$transition-accordion-details` | `$accordion-panel-transition-property`, `-duration` and `-timing`, or the `--tblr-accordion-panel-transition-*` custom properties. |

```diff
- <div class="accordion" id="faq">
-   <div class="accordion-item">
-     <h2 class="accordion-header">
-       <button class="accordion-button" type="button" data-bs-toggle="collapse" data-bs-target="#faq-1" aria-expanded="true" aria-controls="faq-1">Question</button>
-     </h2>
-     <div id="faq-1" class="accordion-collapse collapse show" data-bs-parent="#faq">
-       <div class="accordion-body">Answer</div>
-     </div>
-   </div>
- </div>
+ <div class="accordion">
+   <details class="accordion-item" name="faq" open>
+     <summary class="accordion-header">Question</summary>
+     <div class="accordion-body">Answer</div>
+   </details>
+ </div>
```

The panel height animates only in browsers that support `interpolate-size`. Other browsers open and close the panel at once.

### Carousel

The carousel can now show several slides at once, put its controls in an overlay row and loop. All of it is opt-in. Two details changed for every carousel:

- A slide that is fully out of view gets the `inert` attribute, so the keyboard and screen readers skip its links and buttons. The attribute is removed when the slide comes into view. Do not rely on focusing an element inside a hidden slide.
- A move started by a control, an indicator, the keyboard or a method is a 300 ms animation run by the plugin. `slid.bs.carousel` fires when the slide rests. With `prefers-reduced-motion` the slide changes at once.

`ends: "loop"` is now a valid value. Before, it threw a `TypeError`.

### Modal is now Dialog

The modal takes the name, the markup and the JavaScript API of the Bootstrap 6 dialog. The old names are removed, with no alias. The dialog is a native `<dialog>` element, and it is the panel itself: the header, the body and the footer go directly inside it.

```diff
- <button data-bs-toggle="modal" data-bs-target="#example">Open</button>
- <div class="modal modal-blur fade" id="example" tabindex="-1" role="dialog" aria-labelledby="example-title" aria-hidden="true">
-   <div class="modal-dialog modal-lg modal-dialog-centered">
-     <div class="modal-content">
-       <div class="modal-header">
-         <h5 class="modal-title" id="example-title">Title</h5>
-         <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
-       </div>
-       <div class="modal-body">...</div>
-       <div class="modal-footer">...</div>
-     </div>
-   </div>
- </div>
+ <button data-bs-toggle="dialog" data-bs-target="#example">Open</button>
+ <dialog class="dialog dialog-blur dialog-lg" id="example" aria-labelledby="example-title">
+   <div class="dialog-header">
+     <h5 class="dialog-title" id="example-title">Title</h5>
+     <button type="button" class="btn-close" data-bs-dismiss="dialog" aria-label="Close"></button>
+   </div>
+   <div class="dialog-body">...</div>
+   <div class="dialog-footer">...</div>
+ </dialog>
```

| Removed or changed | Use instead |
| --- | --- |
| `.modal` on a `<div>` | `.dialog` on a `<dialog>`. `show()` throws an error on any other element. |
| `.modal-dialog`, `.modal-content` | Remove both elements. Move the size class to the `<dialog>`. |
| `.modal-header`, `.modal-title`, `.modal-body`, `.modal-footer`, `.modal-status`, `.modal-blur` | The same names with `dialog`. |
| `.modal-sm`, `.modal-lg`, `.modal-xl`, `.modal-full-width`, `.modal-fullscreen` | `.dialog-sm`, `.dialog-lg`, `.dialog-xl`, `.dialog-full-width`, `.dialog-fullscreen`, on the `<dialog>`. `.dialog-2xl` is new. |
| `.modal-fullscreen-{sm\|md\|lg\|xl\|xxl}-down` | `.{sm\|md\|lg\|xl\|xxl}-down:dialog-fullscreen` |
| `.modal-dialog-centered` | Remove it. A dialog is in the middle of the window. Add `.dialog-top` to keep it at the top. |
| `.modal-dialog-scrollable` | `.dialog-scrollable`, on the `<dialog>`. |
| `.fade` | Remove it. A dialog always has a transition, and `.dialog-instant` turns it off. With `.fade` left on it, the dialog stays invisible. |
| `.show` on an open modal, `display: block` | The `open` attribute: `.dialog[open]` in CSS, `dialog.open` in JavaScript. While it closes, the dialog has the class `.hiding`. |
| `.modal-backdrop`, `$zindex-modal-backdrop` | Style `.dialog::backdrop`, or set `--tblr-dialog-backdrop-bg` and `--tblr-dialog-backdrop-blur` on `.dialog`. |
| `.modal-open` on `<body>` | `.dialog-open` on `<html>`. |
| `.modal-static` | `.dialog-static` |
| `data-bs-toggle="modal"`, `data-bs-dismiss="modal"` | `data-bs-toggle="dialog"`, `data-bs-dismiss="dialog"` |
| The `Modal` export | `Dialog`, with the same methods. |
| `show.bs.modal`, `shown.bs.modal`, `hide.bs.modal`, `hidden.bs.modal`, `hidePrevented.bs.modal` | The same names with `.bs.dialog`. |
| The `focus` option | Remove it. The browser always moves focus into an open dialog, to the first control or the one with `autofocus`. |
| `backdrop: false` | The page is not dimmed, but it can't be used while the dialog is open. Set `modal: false` to keep the page in use. |
| Popups and toasts appended to `<body>` | Append them to the dialog. An open dialog covers everything outside it. |

A button that opens a dialog from inside another dialog replaces the first one, as before. The new dialog now opens before the old one closes, so `show.bs.dialog` of the new one fires before `hide.bs.dialog` of the old one, and either can stop the change.

`AlertDialog` looks and works the same, but it builds the `.dialog` markup now. Change your own CSS for `.alert-dialog .modal-body`, and listen to `hidden.bs.dialog` in place of `hidden.bs.modal`.

The variables changed too:

| Removed | Use instead |
| --- | --- |
| `--tblr-modal-*` | `--tblr-dialog-*` |
| `--tblr-modal-backdrop-opacity` | Put the opacity in the color of `--tblr-dialog-backdrop-bg`. For the backdrop of every component, set `--tblr-backdrop-opacity`. |
| `--tblr-modal-header-padding-x`, `--tblr-modal-header-padding-y` | `--tblr-dialog-header-padding` |
| `--tblr-modal-footer-padding-y` | `--tblr-dialog-footer-padding`. `--tblr-dialog-footer-gap` is the space between the buttons, which have no margin of their own now. |
| `$modal-*` | `$dialog-*`. The widths are `$dialog-width` and the `$dialog-sizes` map. |
| `$zindex-modal` | `$zindex-dialog` |
| The `overlay-backdrop()` mixin | Removed. The browser draws the backdrop. |

### Offcanvas is now Drawer

The offcanvas takes the name and the JavaScript API of the Bootstrap 6 drawer. The old names are removed, with no alias. The drawer is a native `<dialog>` element, so change the element too, and remove the attributes the browser now sets on its own.

```diff
- <button data-bs-toggle="offcanvas" data-bs-target="#example">Open</button>
- <div class="offcanvas offcanvas-start" id="example" tabindex="-1" aria-labelledby="example-title">
-   <div class="offcanvas-header">
-     <h5 class="offcanvas-title" id="example-title">Title</h5>
-     <button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close"></button>
-   </div>
-   <div class="offcanvas-body">...</div>
- </div>
+ <button data-bs-toggle="drawer" data-bs-target="#example">Open</button>
+ <dialog class="drawer drawer-start" id="example" aria-labelledby="example-title">
+   <div class="drawer-header">
+     <h5 class="drawer-title" id="example-title">Title</h5>
+     <button type="button" class="btn-close" data-bs-dismiss="drawer" aria-label="Close"></button>
+   </div>
+   <div class="drawer-body">...</div>
+ </dialog>
```

| Removed or changed | Use instead |
| --- | --- |
| `.offcanvas` on a `<div>` | `.drawer` on a `<dialog>`. `show()` throws an error on any other element. |
| `.offcanvas-header`, `.offcanvas-title`, `.offcanvas-body`, `.offcanvas-footer` | The same names with `drawer`. |
| `.offcanvas-start`, `.offcanvas-end`, `.offcanvas-top`, `.offcanvas-bottom` | The same names with `drawer`. `.drawer-fullscreen` is new. |
| `.offcanvas-narrow`, `.offcanvas-floating`, `.offcanvas-inset` | The same names with `drawer`. |
| `.offcanvas-{sm\|md\|lg\|xl\|xxl}` | `.{sm\|md\|lg\|xl\|xxl}:drawer` |
| `.show` and `.showing` on an open panel | The `open` attribute: `.drawer[open]` in CSS, `panel.open` in JavaScript. While it closes, the panel has the class `.hiding`. |
| `.offcanvas.show` in the markup, to open a panel when the page loads | The `open` attribute: `<dialog class="drawer drawer-start" open>`. The panel has no backdrop then, and the page stays in use. For a modal panel call `Drawer.getOrCreateInstance(panel).show()`. |
| `.offcanvas-backdrop`, `$zindex-offcanvas-backdrop` | Style `.drawer::backdrop`, or set `--tblr-drawer-backdrop-bg`, `--tblr-drawer-backdrop-opacity` and `--tblr-drawer-backdrop-blur` on `.drawer`. |
| `data-bs-toggle="offcanvas"`, `data-bs-dismiss="offcanvas"` | `data-bs-toggle="drawer"`, `data-bs-dismiss="drawer"` |
| The `Offcanvas` export | `Drawer`, with the same methods and options. |
| `show.bs.offcanvas`, `shown.bs.offcanvas`, `hide.bs.offcanvas`, `hidden.bs.offcanvas`, `hidePrevented.bs.offcanvas` | The same names with `.bs.drawer`. |
| `data-bs-offcanvas-style="floating"` on `<html>`, `offcanvas-style` in the theme settings | `data-bs-drawer-style="floating"`, `drawer-style`. A choice saved in the browser under the old name (`tabler-offcanvas-style`) is not read. |
| `--tblr-offcanvas-*`, `$offcanvas-*`, `$zindex-offcanvas` | `--tblr-drawer-*`, `$drawer-*`, `$zindex-drawer` |
| `backdrop: false` | The page is not dimmed, but it can't be used while the panel is open. Add `scroll: true` to keep the page usable next to the panel. |
| `tabindex="-1"` on the panel | Remove it. The browser moves focus into an open panel, to the first control or the one with `autofocus`. |
| Popups appended to `<body>` | Append them to the panel. An open panel covers everything outside it. |
| A panel inside a `.{breakpoint}:navbar-expand` navbar | From the breakpoint up the panel has no box of its own (`display: contents`). Move styles from `.offcanvas` to `.drawer-body`, which is the flex item now. |

### Dropdown is now Menu

The dropdown is the Menu now, with the names of Bootstrap 6. The old classes, attributes, events and exports are removed, so change them when you update.

| 1.x | 2.0 |
| --- | --- |
| `.dropdown-menu` | `.menu` |
| `.dropdown-item` | `.menu-item` |
| `.dropdown-item-text` | `.menu-text` |
| `.dropdown-header`, `.dropdown-divider` | `.menu-header`, `.menu-divider` |
| `.dropdown-toggle`, `.dropdown-toggle-split` | `.menu-toggle`, `.menu-toggle-split` |
| `.dropdown-menu-arrow`, `.dropdown-menu-card`, `.dropdown-menu-columns`, `.dropdown-menu-column`, `.dropdown-menu-dark`, `.dropdown-menu-scrollable` | `.menu-arrow`, `.menu-card`, `.menu-columns`, `.menu-column`, `.menu-dark`, `.menu-scrollable` |
| `.dropdown-item-icon`, `.dropdown-item-indicator` | `.menu-item-icon`, `.menu-item-indicator` |
| `.dropdown` wrapper | Remove the class. The wrapper needs no class. |
| `data-bs-toggle="dropdown"` | `data-bs-toggle="menu"` |
| `.dropup`, `.dropend`, `.dropstart` on the wrapper | `data-bs-placement="top-start"`, `"end-start"`, `"start-start"` on the toggle |
| `.dropdown-center`, `.dropup-center` on the wrapper | `data-bs-placement="bottom"`, `"top"` on the toggle |
| `.dropdown-menu-end` on the menu | `data-bs-placement="bottom-end"` on the toggle |
| `.dropdown-menu-md-end` on the menu | `data-bs-placement="bottom-start md:bottom-end"` on the toggle |
| `show.bs.dropdown`, `shown.bs.dropdown`, `hide.bs.dropdown`, `hidden.bs.dropdown` | `show.bs.menu`, `shown.bs.menu`, `hide.bs.menu`, `hidden.bs.menu` |
| `Dropdown` export, `DropdownConfig` type | `Menu`, `MenuConfig` |
| `--tblr-dropdown-*`, `--tblr-dropdown-link-*` | `--tblr-menu-*`, `--tblr-menu-item-*` |
| `$dropdown-*`, `$zindex-dropdown` | `$menu-*`, `$zindex-menu` |
| A menu in a `.dropend` wrapper inside a menu | A `.submenu` wrapper, see [Menu](docs/content/ui/components/menu.mdx) |

```diff
- <div class="dropdown">
-   <button class="btn dropdown-toggle" type="button" data-bs-toggle="dropdown">Actions</button>
-   <div class="dropdown-menu dropdown-menu-end">
-     <a class="dropdown-item" href="#">Edit</a>
-     <div class="dropdown-divider"></div>
-     <a class="dropdown-item" href="#">Delete</a>
+ <div>
+   <button class="btn menu-toggle" type="button" data-bs-toggle="menu" data-bs-placement="bottom-end">Actions</button>
+   <div class="menu">
+     <a class="menu-item" href="#">Edit</a>
+     <div class="menu-divider"></div>
+     <a class="menu-item" href="#">Delete</a>
    </div>
  </div>
```

```diff
- import { Dropdown } from '@tabler/core'
- Dropdown.getOrCreateInstance(toggle).show()
- toggle.addEventListener('shown.bs.dropdown', onShown)
+ import { Menu } from '@tabler/core'
+ Menu.getOrCreateInstance(toggle).show()
+ toggle.addEventListener('shown.bs.menu', onShown)
```

The shadow token `--tblr-shadow-dropdown` keeps its name.

### ScrollSpy

`ScrollSpy` now marks the section that crosses one activation line, 12% below the top of the scroll area.

| Changed | Use instead |
| --- | --- |
| `offset` option and `data-bs-offset` | Removed. Set `topMargin` to the distance of the line from the top, in `px` or `%`. |
| `rootMargin` default, `0px 0px -25%` | Now `null`, so the line comes from `topMargin`. A value you set still goes to the observer and turns `topMargin` off. |
| `threshold` default, `[0.1, 0.5, 1]` | Now `[0]`. |

```diff
- <div data-bs-spy="scroll" data-bs-target="#menu" data-bs-offset="96">
+ <div data-bs-spy="scroll" data-bs-target="#menu" data-bs-top-margin="96px">
```

### Sass files

The compiled CSS is the same, and `@use '@tabler/core/scss/tabler' with (…)` takes the same variables as before. Only projects that load single Sass files from `scss/` need a change.

| Changed | What to do |
| --- | --- |
| `scss/_settings.scss`, `_variables-dark.scss` and `_maps.scss` | Removed. Their variables are in `_config.scss` (flags, spacing, type, grid, breakpoints), `_colors.scss` (the palette) and `_theme.scss` (theme colors, dark values, utility maps). |
| `scss/_variables.scss` | Now holds only the values that more than one component reads. A variable that one component reads is at the top of that component's file, for example `$alert-padding-y` in `ui/_alerts.scss`. |
| `$flag-countries`, `$payment-providers` and `$social-apps` | Moved out of `_variables.scss`. Load `scss/ui/flags`, `scss/ui/payments` or `scss/ui/social` to read them. |
| `scss/_config.scss` | Used to forward every variable and mixin. It now holds the configuration only. The file that forwards everything is `scss/_tokens.scss`. |

```diff
- @use '@tabler/core/scss/config' as *;
+ @use '@tabler/core/scss/tokens' as *;
```

### Check marks drawn as masks

The tick and the dot of `.form-colorinput`, `.form-imagecheck` and `.form-selectgroup-check` are now CSS masks, like the mark of `.form-check-input`. The SVG no longer has a colour inside. The colour is the `background-color` of a pseudo-element.

| Changed | What to do |
| --- | --- |
| `.form-selectgroup-check` draws its mark in `::before` | To change the icon, set `mask-image` on `.form-selectgroup-check::before`. A `background-image` on the element no longer replaces the mark. |
| `.form-imagecheck-figure` draws its mark in `::after`; `::before` is only the box | To change the icon, set `mask-image` on `.form-imagecheck-figure::after`. Move your own `::after` content to another element. |
| `.form-colorinput-color::before` is a mask | To change the icon, set `mask-image`. To change its colour, set `background-color`. |
| `$form-check-input-checked-bg-repeat` | Deprecated. It still compiles, but nothing reads it. A mask is never repeated. |

```diff
- .form-selectgroup-input:checked + .form-selectgroup-label .form-selectgroup-check {
-   background-image: url('star-white.svg');
- }
+ .form-selectgroup-input:checked + .form-selectgroup-label .form-selectgroup-check::before {
+   mask-image: url('star.svg');
+ }
```

The arrow of `.form-select` and the validation icons stay background images, because a `<select>` and an `<input>` have no pseudo-element to mask.

### Cascade layers

Every rule of `tabler.css` now sits in a cascade layer. The order is declared once, at the top of the file:

```css
@layer colors, config, root, reboot, layout, content, forms, components, custom, helpers, utilities;
```

Utility classes no longer carry `!important`. They win because `utilities` is the last layer.

| Changed | What to do |
| --- | --- |
| Your CSS outside a layer wins over every Tabler rule, also over utilities | Check rules that share a property with a utility on the same element, for example `.my-box { display: flex }` next to `.d-none`. Before, the utility won. Now your rule wins. |
| Your CSS inside a layer declared before Tabler's, or a reset loaded in a layer | Declare your layer after `tabler.css`, or use the empty `custom` layer. It sits between `components` and `helpers`. |
| Your `!important` against a Tabler `!important` | A layered `!important` beats one outside a layer. Tabler keeps only a few, for example in print and forced-colors rules. Remove yours and use a plain rule. |
| `$enable-important-utilities` | Removed. Delete the variable from your Sass config. |
| A third-party stylesheet loaded without a layer | It now wins over Tabler's components and utilities. Import it into a layer before `reboot`, for example `@import url('lib.css') layer(vendor);` with `@layer vendor` declared first. |

```diff
- .my-toolbar .btn { margin: 0 !important; }
+ .my-toolbar .btn { margin: 0; }
```

The design tokens on `:root`, the dark mode switches and `tabler-vendors.css` stay outside the layers.

### RFS

RFS, the responsive font size engine from Bootstrap 5, is no longer part of the Sass source. Tabler shipped it turned off (`$enable-rfs: false`), so the compiled `tabler.css` is the same as before. Only projects that compile Tabler from Sass and used RFS are affected.

| Removed or changed | What to do |
| --- | --- |
| `$enable-rfs: true` | No longer rescales anything. The variable is still declared, so your config compiles, and `true` prints a warning. Set a `clamp()` value on the font size variables you want fluid. |
| `$rfs-base-value`, `$rfs-unit`, `$rfs-breakpoint`, `$rfs-breakpoint-unit`, `$rfs-two-dimensional`, `$rfs-factor`, `$rfs-mode`, `$rfs-class`, `$rfs-rem-value`, `$rfs-safari-iframe-resize-bug-fix`, `$rfs-mq-value` | Removed. Delete them from your Sass config. |
| `font-size()` and `rfs()` mixins | Deprecated. They print the value as given and warn. Write the declaration directly. A `px` value is no longer converted to `rem`. |
| `padding()`, `padding-top()`, `padding-bottom()`, `padding-inline-start()`, `padding-inline-end()`, `padding-left()`, `padding-right()` and the same `margin*()` mixins | Removed. Write the declaration directly. |
| `rfs-value()`, `rfs-fluid-value()` and `rfs-token()` functions | Removed. Use the value itself, or `clamp()`. |
| `rfs: true` in a `$utilities` entry, and the third parameter of `generate-utility()` | Removed. The key is ignored. Put `clamp()` values in the utility's `values` map. |

```diff
- @include font-size($h1-font-size);
+ font-size: $h1-font-size;
```

For a fluid size, give the variable a `clamp()` value. With RFS on, a size above `1.25rem` grew with the viewport up to `1200px`. This is the same curve for a `3rem` heading:

```diff
- $enable-rfs: true;
- $h1-font-size: 3rem;
+ $h1-font-size: clamp(1.425rem, 1.425rem + 2.1vw, 3rem);
```

### Card group and horizontal list group

`.card-group` and `.list-group-horizontal-{sm|md|lg|xl|xxl}` now change their layout with a container query, as in Bootstrap 6. Your markup does not need a change:

| Where the element is | Width that decides |
| --- | --- |
| Inside an element with `.contains-inline` or `.contains-size` | The width of that element. This is new. |
| Anywhere else | The width of the viewport, as in 1.x. |

| Changed | What to do |
| --- | --- |
| A card group or a responsive horizontal list group that already sits inside `.contains-inline` or `.contains-size` | It now follows that element. In a container narrower than the breakpoint it stacks, also on a wide screen. Check these places. |
| You want a group to follow its column | Add `.contains-inline` to the column or to another ancestor. The element must get its width from its parent, not from its content. |
| You compile from Sass and want the Bootstrap 6 behavior, with no media query | Set `$enable-container-query-fallback: false`. A group with no query container around it then stays stacked. |
| Your CSS overrides one of these rules inside `@media` | Keep it, and add the same rule in `@container` if you use query containers. |

```diff
- <div class="col-4">
+ <div class="col-4 contains-inline">
    <div class="card-group">...</div>
  </div>
```

`.list-group-horizontal` with no breakpoint is always a row and did not change.

### Checkbox, radio and switch

The one `.form-check` component is now three, with the class names of Bootstrap 6: `.check`, `.radio` and `.switch`. Your markup does not need a change. Every 1.x class still works and looks the same: `.form-check`, `.form-check-input`, `.form-check-label`, `.form-switch`, `.form-check-inline`, `.form-check-reverse`, `.form-check-sm`, `.form-switch-lg`, `.form-check-single` and `.btn-check`.

| 1.x | 2.0, next to the old name |
| --- | --- |
| `<input class="form-check-input" type="checkbox">` | `<input class="check" type="checkbox">` |
| `<input class="form-check-input" type="radio">` | `<input class="radio" type="radio">` |
| `<div class="form-check form-switch"><input class="form-check-input" type="checkbox" role="switch"></div>` | `<div class="switch"><input type="checkbox" role="switch"></div>` |
| `.form-check` around the input and the label | `.form-field`, see below |
| `.form-check-sm` on the wrapper | `.check-sm`, `.radio-sm` or `.switch-sm` on the control, also `-lg` |
| `.form-check-description` | a `.form-text` in a `.form-field-content` |

The new `.switch` is a wrapper: it draws the track and the knob, and the checkbox inside covers it as an invisible layer. A `.check` and a `.radio` sit on the `<input>` itself.

Custom properties have new names, one set for each control. The 1.x names still work as an override, on the input or on an element around it:

| 1.x | 2.0 |
| --- | --- |
| `--tblr-form-check-input-width` | `--tblr-check-size`, `--tblr-radio-size` |
| `--tblr-form-check-{bg,box-shadow,icon-color,focus-border-color,active-filter,checked-bg,checked-border-color,disabled-opacity,transition}` | `--tblr-check-*` and `--tblr-radio-*` with the same ending |
| `--tblr-form-check-border-radius`, `--tblr-form-check-indeterminate-{bg,border-color}` | `--tblr-check-*` with the same ending |
| `--tblr-form-check-icon` | `--tblr-check-icon-checked`; the dash is `--tblr-check-icon-indeterminate` |
| `--tblr-form-check-border` | still read; the color alone is `--tblr-check-border-color` and `--tblr-radio-border-color` |
| `--tblr-form-switch-{width,height,bg,border-radius,disabled-bg}` | `--tblr-switch-*` with the same ending |
| `--tblr-form-switch-color`, `-checked-color`, `-disabled-color` | `--tblr-switch-indicator-bg`, `--tblr-switch-checked-indicator-bg`, `--tblr-switch-disabled-indicator-bg` |

| Changed | What to do |
| --- | --- |
| `--tblr-form-check-*` and `--tblr-form-switch-*` are no longer declared on `.form-check-input` and `.form-switch` (except `--tblr-form-switch-width` and `--tblr-form-switch-padding-start`). They are read only as overrides. | If your CSS reads one with `var()`, read the new name, or give `var()` a fallback. Setting one still works. |
| `--tblr-form-switch-focus-color` is gone and `$form-switch-focus-color` is deprecated: it still compiles, but has no effect. The knob keeps its color on focus. | Remove them. Use `--tblr-switch-indicator-bg` for the knob. |
| `--tblr-form-switch-knob-offset`, `-knob-size`, `-knob-inset` and `-knob-travel` are gone. | Use `--tblr-switch-padding` and `--tblr-switch-indicator-width`. |
| The dot of a radio is a plain shape and no longer a mask. `--tblr-form-check-icon` does not change it. | Color it with `--tblr-radio-icon-color`. `$form-check-radio-checked-bg-image` is still used by the select group and the image check. |
| The token map `$form-check-input-tokens` is now `$check-tokens` and `$radio-tokens`, with the new names as keys. `$form-switch-tokens` keeps only the width and the padding of the wrapper; the look moved to `$switch-tokens`. | Rename the keys in your `@use ... with ()`. The Sass variables (`$form-check-input-*`, `$form-switch-*`) did not change. |
| A checkbox, a radio and a switch now have the same margin above and below. It is `0` at the default size, so nothing moves there. | Nothing, unless you changed the size of a control without changing `--tblr-form-check-min-height`. |

### Form field

`.form-field` is new: a grid for one control with its label, help text and feedback, with the name and the markup of Bootstrap 6. It comes with `.form-field-content`, `.form-field-card` and `.form-group`. It is opt-in. A `<div class="mb-3">` with a `.form-label` works as before.

```diff
- <label class="form-check">
-   <input class="form-check-input" type="checkbox">
-   <span class="form-check-label">Remember me</span>
- </label>
+ <div class="form-field">
+   <input class="check" type="checkbox" id="remember">
+   <label for="remember">Remember me</label>
+ </div>
```

Unlike in Bootstrap 6, the field does not change the spacing of its parts: `.form-label` keeps its bottom margin, `.form-text` and the feedback keep their top margin.

`.form-group` had no styles in 1.x. If your markup still has the class from Bootstrap 4, it is now a grid. A label and a control inside it keep their order and spacing. The label is now only as wide as its text, and an inline child, such as a `<span>`, takes a full row. Remove the class to get the old layout back.

### Grid gutters

`.row` now spaces its columns with the native CSS `gap`, as in Bootstrap 6. A row has no negative margins and a column has no gutter padding. Class names, breakpoints and gutter sizes did not change, and most layouts look the same.

| Changed | What to do |
| --- | --- |
| A column has no gutter padding | A column with a border or a background is now as wide as its content, and the gutter is outside it. Put the padding you need on an element inside the column. |
| `.p-0` or `.px-0` on a column no longer removes its gutter | Use `.g-0` or `.gx-0` on the row. Other `.px-*` classes on a column are now added to the gutter. |
| Columns sized with `.w-50`, `.w-25` or your own percentage width | They leave no room for the gap, so the last one wraps. Use `.col-6` and `.col-3`, or subtract the gap from your width. |
| A row has no negative margins | Remove wrappers and `overflow` rules that only hid the part of a row that stuck out. A row with `.w-100` or `.mw-100` now fills its parent exactly. |
| `.mt-*` on a row with a vertical gutter (`.g-*`, `.gy-*`, `.row-cards`) | It used to replace the negative margin, so the gutter was added to it. Now it is the whole space above the row. Use a larger class if you want the old distance. |
| A row with a vertical gutter right after a `<legend>` | The gutter is no longer added above the row, so the space is the same as under a `<label>`. |
| `.mt-*` or `.mt-0` on a column | It used to replace the vertical gutter. Now it is added to the gutter. |
| `.gap-*` on a `.row` | Do not use it. The column widths follow `.g-*`, `.gx-*` and `.gy-*`, so use these. |
| A numbered column that is also a `.row`, or has its own `.g-*` | Its width would follow its own gutter and not the one of the row around it. Put the inner row in the column. |
| A gutter set to a bare `0` in your CSS (`--tblr-gutter-x: 0`) | Write `0px`. The column widths use it in `calc()`, which needs a unit. |
| Your CSS that repeats `calc(var(--tblr-gutter-x) * .5)` as padding or margin | Remove it inside a row. Containers still use this padding. |
| `make-col()` and `make-col-offset()` in Sass, outside a row | Pass `$gap: 0px` to get a plain percentage. |

```diff
  <div class="row g-3">
-   <div class="col-6 bg-surface border">
-     Content
+   <div class="col-6">
+     <div class="bg-surface border p-2">Content</div>
    </div>
  </div>
```

```diff
- <div class="row g-3 mt-1">
+ <div class="row g-3 mt-3">
```

A column class outside a row, for example `.placeholder.col-6`, keeps its plain percentage width. The same is true in a class of your own built with `make-row()`: use `make-col()` for its columns there.

### Type scale

2.0 adds the text sizes of Bootstrap 6, `.text-xs` to `.text-6xl`, next to Tabler's own `.heading-*` and `.label-*`. A few sizes that exist in 1.x change with them.

| Changed | What to do |
| --- | --- |
| `h6`, `.h6` and `.fs-6` are 12px, the same as `h5`. In 1.x they were 10px. | Use `.text-2xs` for 10px text. |
| `.display-1` to `.display-6` have a fixed line height, for example 88px for `.display-1`. In 1.x it was `1.2` times the font size. | Set `--tblr-line-height-display-1` to `1.2` to get the old one back, and the same for the other levels. |
| `--tblr-line-height-sm`, `--tblr-line-height-lg` and `--tblr-line-height-xl` have the values of Bootstrap 6: `1.5`, `1.5` and `1.4286`. In 1.x they were `1.1429`, `1.7143` and `2`. | Write the number in your CSS if you need the old value. `.lh-sm` and `.lh-lg` did not change. |
| The Sass variable `$line-height-xl` is removed. Only `--tblr-line-height-xl` used it. | Delete it from your Sass config. To change the line height of `.text-xl`, set `--tblr-line-height-xl` in your CSS. |

### Collapse and toast transitions

Collapse and Toast now animate from CSS, as in Bootstrap 6. The JavaScript only changes classes: it no longer measures the element or writes a `height` or `width` to its `style`. Markup, `data-bs-*` attributes, options, methods and the `show`, `shown`, `hide` and `hidden` events did not change.

| Changed | What to do |
| --- | --- |
| The collapse animation needs `interpolate-size`. A browser without it opens and closes the element at once. | Nothing. The content is never left hidden or cut. |
| During a transition the element has `.collapse`, `.collapsing` and, on the way in, `.show`. In 1.x it had `.collapsing` only. | CSS or JavaScript that looks for `.collapsing` still works. A selector such as `.collapsing:not(.collapse)` does not match any more. |
| In a group with `data-bs-parent`, a click on another item is ignored while one item is still opening or closing. In 1.x it opened the second item and left both open. | Nothing. |
| No inline `height` or `width` on a collapsing element. | Remove code that reads `element.style.height` during the transition. Read `getBoundingClientRect()` instead. |
| An open `.collapse-horizontal` is as wide as its content (`width: fit-content`). In 1.x it was as wide as its container. | Set a `width` on the element if it has to fill the container. |
| A closed `.collapse` has `transition-property: none` in browsers that support `interpolate-size`. This also covers one that you keep visible without `.show`, such as `.navbar-collapse` above its breakpoint or `.collapse.d-lg-block`. | If your CSS sets a `transition` on such an element, use a selector that is more specific than `.collapse:not(.show, .collapsing)`, or put the transition on a child. |
| `$transition-collapse` and `$transition-collapse-width` are used in one `transition`, together with `display`. | Keep each of them as a single `property duration easing` value. `$transition-collapse: null` turns the animation off. |
| A toast loses `.show` when `hide()` starts, not when it ends. `isShown()` is `false` from that moment. | Use `hidden.bs.toast` to know that the toast has left the screen. |
| `.toast.showing` no longer sets `opacity: 0`. The class is still on the toast while it hides, and `.hide` after it. | Remove CSS that restyles `.toast.showing` to change the fade. Set `--tblr-toast-transition-duration`, `--tblr-toast-transition-timing` or `--tblr-toast-enter-offset` instead. |
| `show()` on a toast that is hiding, or `hide()` on one that is still fading in, reverses the animation. Only the last call fires its `shown` or `hidden` event. | Nothing. In 1.x the toast could end hidden after `show()`. |

Firefox does not animate `display` yet, so a toast fades in there and disappears without the fade-out.

## Upgrading to Tabler 1.5

The 1.4 to 1.5 upgrade guide lives in the documentation: [Upgrade to 1.5](https://docs.tabler.io/ui/getting-started/upgrade/).

It covers every breaking change between 1.4 and 1.5, with a before and after example for each one.
