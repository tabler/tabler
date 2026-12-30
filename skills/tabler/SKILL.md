---
name: tabler
description: Build admin dashboards and app UIs with Tabler, the open source UI kit built on Bootstrap 5. Use when a project uses Tabler or @tabler/core, or when asked for a dashboard, admin panel, settings page, data table or form styled with Tabler. Covers installation, the page layout, where to read the real component markup and the rules that keep the output consistent.
---

# Tabler

Tabler is a free, MIT-licensed UI kit for admin dashboards built on Bootstrap 5. It ships compiled CSS and JavaScript in the `@tabler/core` npm package, and every Bootstrap 5 class and JavaScript behaviour keeps working underneath it.

## Read the docs, do not guess class names

The documentation at https://docs.tabler.io is published for agents:

- `https://docs.tabler.io/llms.txt` lists every page with a one-line summary and a class reference for every component. Read it first to find the right page.
- Append `.md` to any docs url to get that page as markdown, for example `https://docs.tabler.io/ui/components/card.md`. The file holds the prose and the exact markup of every example.
- `https://docs.tabler.io/llms-full.txt` is the whole documentation in one file.

Before writing markup for a component, fetch its `.md` page and copy the example that is closest to the task. Only use classes that appear in the docs or in Bootstrap 5. Do not invent `tabler-*` classes.

## Install

Plain HTML, from the CDN:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tabler/core@1.8.7/dist/css/tabler.min.css" integrity="sha384-xq+7PbO31+Xu0vIeUX4WhnCkuSbVR/o4VAyKGAsJYeUz5bNYcED6NDxqS9LX/WwA" crossorigin="anonymous" />
<script type="module" src="https://cdn.jsdelivr.net/npm/@tabler/core@1.8.7/dist/js/tabler.min.js" integrity="sha384-/xH03DhvTVN0cgQtKZIw15nNVhWaPvdb7HSqWPzg2iMyZ0UhTwxlTlQNvwgN94TT" crossorigin="anonymous"></script>
```

Put the stylesheet in `<head>` and the script at the end of `<body>`. When the tags carry `integrity` and `crossorigin` attributes, keep them unchanged; the hashes belong to this exact version. In a project with a bundler install the package and import the CSS file and the package itself:

```shell
npm install @tabler/core
```

```js
import '@tabler/core/dist/css/tabler.min.css'
import '@tabler/core'
```

Optional plugin stylesheets live next to the core file: `tabler-flags.min.css`, `tabler-socials.min.css`, `tabler-payments.min.css`, `tabler-vendors.min.css`, `tabler-marketing.min.css`, `tabler-themes.min.css`, `tabler-fonts.min.css` (since 1.9.0). Framework guides for React, Vue, Next.js, Nuxt, Angular, SvelteKit, Astro, Laravel, Rails, Django and Symfony are at `https://docs.tabler.io/ui/getting-started/frameworks`.

Tabler uses the system fonts by default. Load `tabler-fonts.min.css` after the core stylesheet to set the page in Inter and JetBrains Mono from `dist/fonts`; keep `dist/fonts` next to `dist/css` when you host the files yourself. For another font, or a framework font loader such as `next/font`, leave that stylesheet out and set `--tblr-font-sans-serif` or `--tblr-font-monospace`. Details are at `https://docs.tabler.io/ui/getting-started/customize.md`.

## Page skeleton

Every app page follows the same structure. `https://docs.tabler.io/ui/layout/page-layouts.md` has the complete markup for the horizontal, vertical and combined navigation variants.

```html
<div class="page">
  <header class="navbar md:navbar-expand print:d-none">
    <!-- brand, navigation, user menu -->
  </header>
  <div class="page-wrapper">
    <div class="page-header print:d-none">
      <div class="xl:container">
        <div class="row g-2 align-items-center">
          <div class="col">
            <div class="page-pretitle">Overview</div>
            <h1 class="page-title">Dashboard</h1>
          </div>
          <div class="col-auto ms-auto print:d-none">
            <!-- page actions -->
          </div>
        </div>
      </div>
    </div>
    <div class="page-body">
      <div class="xl:container">
        <div class="row row-deck row-cards">
          <!-- cards -->
        </div>
      </div>
    </div>
    <footer class="footer footer-transparent print:d-none">
      <div class="xl:container"><!-- footer links --></div>
    </footer>
  </div>
</div>
```

- A sidebar is `<dialog class="sidebar">` placed before `.page-wrapper`.
- Content goes in cards: `.card` with `.card-header`, `.card-body`, `.card-footer`. Put cards in `.row.row-deck.row-cards` so they align in height.
- Use `.xl:container` for boxed pages and `.container-fluid` for full-width ones.

## Icons

Icons are inline SVGs from Tabler Icons (`https://tabler.io/icons`, also the `@tabler/icons` packages). Give the `<svg>` the `icon` class, and add `icon-sm`, `icon-md` or `icon-lg` for size. In a button or link the icon goes before the text. Decorative icons get `aria-hidden="true"`.

## Colour modes and theming

Set `data-bs-theme="dark"`, `"light"` or `"auto"` on `<html>` to pick the colour mode. `data-bs-theme-base`, `data-bs-theme-font`, `data-bs-theme-primary` and `data-bs-theme-radius` adjust the gray shade, font family, primary colour and corner radius. Details are at `https://docs.tabler.io/ui/getting-started/color-modes.md` and `https://docs.tabler.io/ui/getting-started/customize.md`.

Colours are Bootstrap-style names: `primary`, `secondary`, `success`, `warning`, `danger`, `info` plus Tabler's palette (`blue`, `azure`, `indigo`, `purple`, `pink`, `red`, `orange`, `yellow`, `lime`, `green`, `teal`, `cyan`). They work as `bg-{color}`, `text-{color}`, `btn-{color}`, `badge bg-{color}`, `alert-{color}` and so on.

## Interactive components

Menus, dialogs, offcanvas, tooltips, popovers, toasts, tabs and collapse use the Bootstrap data API: `data-bs-toggle`, `data-bs-target`, `data-bs-dismiss`. Tooltips and popovers are initialised automatically by `tabler.min.js` when the element has `data-bs-toggle="tooltip"` or `data-bs-toggle="popover"`. No extra JavaScript is needed for the rest. A dialog is a native `<dialog class="dialog">` element, opened with `data-bs-toggle="dialog"`.

## Rules of thumb

- Reach for a Tabler component before writing custom CSS. Spacing, colour and typography come from Bootstrap utilities (`mb-3`, `text-secondary`, `fw-medium`).
- Which spacing step, control size or card size to use, and how a page is composed, is the subject of the `tabler-design` skill. Read it before laying out a page.
- Forms use `.form-label`, `.form-control`, `.form-select`, `.form-check` and `.form-text`, the same as Bootstrap.
- Tables use `.table` inside `.table-responsive`, often with `.card-table` when they fill a card.
- Keep markup accessible: real `<button>` elements, labels on inputs, `aria-label` on icon-only buttons.
- The live demo at https://preview.tabler.io shows every layout and component in use. When unsure how pieces fit together, look at the matching demo page.
