# Page composition

Each recipe below is the content of `.page-wrapper`: a page header and a page body. The navbar or sidebar around it is in `https://docs.tabler.io/ui/layout/page-layouts.md`. Each recipe matches a page of the live demo, so open that page when you need more detail.

## Rules for every page

- `.page-header` holds one `.container-xl` with one `.row.g-2.align-items-center`: the title in `.col`, the actions in `.col-auto.ms-auto` inside a `.btn-list`.
- The title is an `h1.page-title`. An optional description goes below it as `div.text-secondary.mt-1`.
- No `.page-pretitle` by default. Use one only when the page is one of several views of the same thing and the pretitle names that thing: the project name above "Settings".
- One primary button per page header. Other actions are plain `btn`.
- The primary button is one element with an icon and a text at every width. Do not add a second, icon-only copy for phones (`d-sm-none btn-icon` next to `d-none d-sm-inline-block`).
- Only the primary button has an icon. A plain `btn` next to it is text only.
- At most two buttons with a text. Further actions go in a menu under a `btn btn-icon` with an `aria-label`, placed first in the `.btn-list`.
- Several facts under the title (client, date, amount) are a `ul.list-inline.list-inline-dots.text-secondary.mt-1.mb-0`. One sentence of description stays a `div.text-secondary.mt-1`.
- The status of the thing the page is about is a `badge bg-*-lt ms-2` inside the `h1.page-title`, right after the name.
- A detail page has a breadcrumb above the title, in a `div.mb-1` before the row. Top-level pages have none: the navigation shows where the user is. Do not put a breadcrumb in the actions column, and do not use a "back" link instead.
- The breadcrumb lists only the parents of the page, starting at the section in the navigation: no "Home", no app name, no item for the current page, which is the title under it. At most three items. It is a `nav aria-label="Breadcrumb"` with an `ol.breadcrumb.breadcrumb-muted` and the default "/" divider: no `breadcrumb-arrows`, `breadcrumb-dots` or `breadcrumb-bullets`.

```html
<div class="mb-1">
  <nav aria-label="Breadcrumb">
    <ol class="breadcrumb breadcrumb-muted">
      <li class="breadcrumb-item"><a href="/billing">Billing</a></li>
      <li class="breadcrumb-item"><a href="/billing/invoices">Invoices</a></li>
    </ol>
  </nav>
</div>
```

- A search over the whole page, when the page is a grid of cards and not one card, goes in the `.btn-list` of the page header, before the primary button: a default-size `.input-icon`. When the page is one card with a table, the search is in the card header.
- The page header has no tabs. Views of the same thing are a card with `card-header-tabs` in the page body.
- `.page-body` holds one `.container-xl`, and in it one `.row.row-cards`, or a single card.
- Do not add margins or padding to `.page-header`, `.page-body` or the containers. The distances between navbar, header and body are built in.

## Column patterns

| Content | Columns |
| --- | --- |
| Four KPI cards | `col-sm-6 col-lg-3` each |
| Three equal cards | `col-md-6 col-lg-4` each |
| Two equal cards | `col-lg-6` each |
| Main content and a summary or context column | `col-lg-8`, then `col-lg-4` |
| Filters or navigation and the results | `col-lg-3`, then `col-lg-9` |
| A page with one form of four to eight fields | one `col-lg-8`, at the start |
| A full-width table or chart | `col-12` |

Keep one pattern per row. A row of four KPI cards followed by a row of two charts reads as a dashboard; cards of five different widths do not.

## The side column

- What controls the content comes before it: filters and navigation are on the left. What sums it up comes after it: a summary, totals, details of the owner are on the right.
- The split starts at `lg`. Below it a summary column stacks under the content, in source order. A column of filters becomes an offcanvas below `lg` (`offcanvas-lg`, see [patterns.md](patterns.md)), so the results stay at the top. Do not reorder columns with `order-*` and do not hide a side column with `d-none`.
- The side column scrolls with the page. Do not add `sticky-top`: it has no offset, so the card sticks to the very edge of the viewport.
- Cards that stand side by side as equals (KPIs, charts, lists) are in a `row row-deck row-cards`, so they share one height. A main column next to a side column is two stacks: no `row-deck` there.
- Navigation between the sections of one area (settings, an inbox, a chat) is not a side column. It is one card split by `.row.g-0`, with the menu in a column with `border-end`.
- A page with one form does not stretch it over the whole container. Put the card in a `col-lg-8` at the start of the row, so the page title stays where it is on every other page. `container-narrow` is for pages to read, `container-tight` for sign in.

## Navigation

The markup of the navbar and the sidebar is in `https://docs.tabler.io/ui/layout/navbars.md` and `https://docs.tabler.io/ui/layout/page-layouts.md`. Copy it from there; the rules below say which one to use and what goes in it.

- Up to seven top-level items: the horizontal navbar. Eight or more, or items that fall into groups: the sidebar (`navbar-vertical`). Use both at once only when the top bar carries global tools (a search, an organisation switcher), not a second menu.
- Every top-level item has a `nav-link-icon` and a `nav-link-title`, in the navbar too. The sidebar needs the icon when it folds, and the same markup then works in both layouts. Items of a submenu have no icons.
- A sidebar with eight or more items is grouped with `li.nav-section-title`, two to six items per group. No label over a single item, and none in a short menu.
- A menu has two levels at most: an item and its submenu. A third level is navigation inside the page: one card split by `.row.g-0`, or `card-header-tabs`.
- The navigation has the colour of the page. `data-bs-navbar-theme="dark"` or `"primary"` is a brand decision for the whole application, set once on `<html>`, never on one page.
- No primary button in the navbar: actions belong to the page header. The end of the navbar holds global tools only, in this order: search, notifications, the user menu last.
- Unread notifications are an empty `<span class="badge bg-red"></span>` inside the `nav-link` of the icon. The only other place for an empty badge is presence on an avatar. A badge with a number goes only on a menu item with a text.
- The user block in the sidebar is the `navbar-footer` from the docs, as it is, including the `small text-secondary` role. The "no `small`" rule is for page content.

The pieces these pages are built from (card headers, tables, modals, card footers, lists) are in [patterns.md](patterns.md).

## Dashboard

Demo: `https://preview.tabler.io/index.html`

```html
<div class="page-header d-print-none">
  <div class="container-xl">
    <div class="row g-2 align-items-center">
      <div class="col">
        <h1 class="page-title">Dashboard</h1>
      </div>
      <div class="col-auto ms-auto d-print-none">
        <div class="btn-list">
          <a href="#" class="btn">New view</a>
          <a href="#" class="btn btn-primary">New report</a>
        </div>
      </div>
    </div>
  </div>
</div>
<div class="page-body">
  <div class="container-xl">
    <div class="row row-deck row-cards">
      <div class="col-sm-6 col-lg-3">
        <div class="card">
          <div class="card-body">
            <div class="subheader">Total users</div>
            <div class="d-flex align-items-baseline">
              <div class="h1 mb-0 me-2">75,782</div>
              <div class="me-auto">
                <span class="text-success d-inline-flex align-items-center lh-1"><span class="visually-hidden">Increased by </span>2%</span>
              </div>
            </div>
            <div class="text-secondary mt-2">24,635 more than last month</div>
          </div>
        </div>
      </div>
      <!-- three more KPI cards with the same columns -->
      <div class="col-lg-8">
        <div class="card">
          <div class="card-body">
            <h2 class="card-title">Traffic summary</h2>
            <!-- chart -->
          </div>
        </div>
      </div>
      <div class="col-lg-4">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Top pages</h2>
          </div>
          <div class="table-responsive">
            <table class="table card-table table-vcenter">
              <!-- rows -->
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
```

- `row-deck` makes the cards of one row equally high. Use it wherever cards stand side by side as equals, not for a main column next to a side column.
- Inside a KPI card the value and its change share one baseline; the `me-2` between them is the one place where a margin on a child is the documented pattern.

## List with a table

Demo: `https://preview.tabler.io/tables.html`

```html
<div class="page-header d-print-none">
  <div class="container-xl">
    <div class="row g-2 align-items-center">
      <div class="col">
        <h1 class="page-title">Invoices</h1>
        <div class="text-secondary mt-1">1-20 of 328 invoices</div>
      </div>
      <div class="col-auto ms-auto d-print-none">
        <div class="btn-list">
          <button type="button" class="btn">Export</button>
          <a href="#" class="btn btn-primary">New invoice</a>
        </div>
      </div>
    </div>
  </div>
</div>
<div class="page-body">
  <div class="container-xl">
    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">All invoices</h2>
          <p class="card-subtitle">Paid, pending and overdue</p>
        </div>
        <div class="ms-auto">
          <div class="row g-2">
            <div class="col">
              <input type="search" class="form-control form-control-sm" placeholder="Search" aria-label="Search invoices" />
            </div>
            <div class="col-auto">
              <select class="form-select form-select-sm" aria-label="Status">
                <option>All statuses</option>
              </select>
            </div>
          </div>
        </div>
      </div>
      <div class="table-responsive">
        <table class="table card-table table-vcenter">
          <thead>
            <tr>
              <th>No.</th>
              <th>Client</th>
              <th>Status</th>
              <th class="text-end">Amount</th>
              <th class="w-1"><span class="visually-hidden">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="text-nowrap"><a href="#" class="text-reset">INV-001401</a></td>
              <td class="text-secondary">Design Works</td>
              <td><span class="badge bg-success-lt">Paid</span></td>
              <td class="text-end">$887</td>
              <td><a href="#" class="btn btn-sm">View</a></td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="card-footer d-flex align-items-center">
        <p class="m-0 text-secondary">Showing 1 to 20 of 328 entries</p>
        <ul class="pagination m-0 ms-auto">
          <!-- page items -->
        </ul>
      </div>
    </div>
  </div>
</div>
```

- Filters live in the card header and use small controls. Page-level actions (create, export) live in the page header and use default buttons.
- The table is a direct child of `.card`, never inside `.card-body`.
- A single card needs no `.row.row-cards` around it.

## Settings form

Demo: `https://preview.tabler.io/settings.html`

```html
<div class="page-header d-print-none">
  <div class="container-xl">
    <div class="row g-2 align-items-center">
      <div class="col">
        <h1 class="page-title">Account settings</h1>
      </div>
    </div>
  </div>
</div>
<div class="page-body">
  <div class="container-xl">
    <div class="card">
      <div class="row g-0">
        <div class="col-12 col-md-3 border-end">
          <div class="card-body">
            <h2 class="subheader">Business settings</h2>
            <nav class="list-group list-group-transparent">
              <a href="#" class="list-group-item list-group-item-action d-flex align-items-center active">My account</a>
              <a href="#" class="list-group-item list-group-item-action d-flex align-items-center">Notifications</a>
            </nav>
          </div>
        </div>
        <div class="col-12 col-md-9 d-flex flex-column">
          <div class="card-body">
            <h2 class="mb-4">My account</h2>
            <h2 class="card-title">Business profile</h2>
            <div class="row g-3">
              <div class="col-md">
                <label class="form-label" for="business-name">Business name</label>
                <input type="text" class="form-control" id="business-name" />
              </div>
              <div class="col-md">
                <label class="form-label" for="business-id">Business ID</label>
                <input type="text" class="form-control" id="business-id" />
              </div>
            </div>
            <h2 class="card-title mt-4">Email</h2>
            <p class="card-subtitle">This contact is shown to others publicly.</p>
            <div class="row g-2">
              <div class="col-auto">
                <input type="email" class="form-control w-auto" aria-label="Email" />
              </div>
              <div class="col-auto">
                <button type="button" class="btn">Change</button>
              </div>
            </div>
          </div>
          <div class="card-footer">
            <div class="btn-list justify-content-end">
              <button type="submit" class="btn btn-primary">Save</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
```

- The whole settings area is one card split by `.row.g-0` and `border-end`, not two cards side by side.
- Each section starts with a `.card-title`; from the second one on it gets `mt-4`. No `hr` between sections.
- The actions are in `.card-footer`, aligned to the end, with the primary button last. A settings page has Save alone; add Cancel before it only when the form was opened from another view.

## Detail page

Demo: `https://preview.tabler.io/profile.html`

```html
<div class="page-header">
  <div class="container-xl">
    <div class="row g-2 align-items-center">
      <div class="col-auto">
        <span class="avatar avatar-lg">DS</span>
      </div>
      <div class="col">
        <h1 class="page-title">Dunn Slane</h1>
        <ul class="list-inline list-inline-dots text-secondary mt-1 mb-0">
          <li class="list-inline-item">Product designer</li>
          <li class="list-inline-item">Warsaw</li>
        </ul>
      </div>
      <div class="col-auto ms-auto">
        <div class="btn-list">
          <button type="button" class="btn">Message</button>
          <button type="button" class="btn btn-primary">Follow</button>
        </div>
      </div>
    </div>
  </div>
</div>
<div class="page-body">
  <div class="container-xl">
    <div class="row row-cards">
      <div class="col-lg-8">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Activity</h2>
          </div>
          <div class="list-group list-group-flush">
            <div class="list-group-item">
              <div class="list-group-item-media"><span class="avatar">JL</span></div>
              <div class="list-group-item-content">
                <div class="list-group-item-title fw-medium">Jeffie Lewzey commented on your post</div>
                <div class="list-group-item-description">2 days ago</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="col-lg-4">
        <div class="row row-cards">
          <div class="col-12">
            <div class="card">
              <div class="card-body">
                <h2 class="card-title">Basic info</h2>
                <dl class="datagrid">
                  <div class="datagrid-item">
                    <dt class="datagrid-title">Location</dt>
                    <dd class="datagrid-content">Warsaw, Poland</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
          <!-- more side cards, each in its own col-12 -->
        </div>
      </div>
    </div>
  </div>
</div>
```

- The wide column holds the main content, the narrow one holds facts. On small screens they stack in source order, so put the main column first.
- Side cards are stacked with a nested `.row.row-cards`, which keeps the 16px between them.
- Label and value pairs are a `.datagrid`, not a table and not a list of paragraphs. See [patterns.md](patterns.md).

## Sign in

Demo: `https://preview.tabler.io/sign-in.html`

```html
<main class="page page-center">
  <div class="container container-tight py-4">
    <div class="text-center mb-4">
      <!-- logo -->
    </div>
    <div class="card card-md">
      <div class="card-body">
        <h1 class="h2 text-center mb-4">Login to your account</h1>
        <form>
          <div class="mb-3">
            <label class="form-label" for="email">Email address</label>
            <input type="email" class="form-control" id="email" autocomplete="email" />
          </div>
          <div class="mb-3">
            <label class="form-label" for="password">Password</label>
            <input type="password" class="form-control" id="password" autocomplete="current-password" />
          </div>
          <label class="form-check">
            <input type="checkbox" class="form-check-input" />
            <span class="form-check-label">Remember me on this device</span>
          </label>
          <div class="form-footer">
            <button type="submit" class="btn btn-primary w-100">Sign in</button>
          </div>
        </form>
      </div>
    </div>
    <div class="text-center text-secondary mt-3">Don't have an account yet? <a href="#">Sign up</a></div>
  </div>
</main>
```

- This page and the standalone error page are the only page types without `.page-header` and `.page-body`: `.page.page-center` centres a `.container-tight`, and `py-4` is part of the pattern.
- The card is `card-md`; the heading inside it and the logo above it both get `mb-4`.
- The submit button is full width because the container is narrow.

## Error page

Where an error stands depends on whether the app can still be shown.

- A 404 or a 403 inside a signed-in app stays in the frame of the app: the navigation stays, and an `.empty` goes straight into the `.page-body` container, with no card and no page header.
- A standalone page is only for an error where the app cannot be shown: 500, 503, maintenance, and a 404 before sign in. It is built like the sign in page.

```html
<main class="page page-center" id="content">
  <div class="container-tight py-4">
    <div class="text-center mb-4">
      <a href="/"><!-- logo --></a>
    </div>
    <div class="empty">
      <div class="empty-img"><!-- illustration --></div>
      <h1 class="empty-title">Something went wrong</h1>
      <p class="empty-subtitle text-secondary">We could not load this page. Try again in a moment.</p>
      <div class="empty-action">
        <div class="btn-list justify-content-center">
          <a href="" class="btn btn-primary">Try again</a>
          <a href="/" class="btn">Go to dashboard</a>
        </div>
      </div>
      <p class="text-secondary small mt-3 mb-0">Error ID: <code>7f3a9c2e</code></p>
    </div>
  </div>
</main>
```

- The standalone page has no card. The logo above it is the same as on the sign in page: a link to the start page in `div.text-center.mb-4`. No `border-top-wide` on the `body`.
- The picture is an illustration (`.empty-img`) when Tabler has one for the error: `not-found`, `403`, `500`, `computer-fix` for maintenance. Otherwise the code of the error goes in `.empty-header`. Never both. The illustration is 128px high in the frame of the app and 256px on a standalone page.
- The title says what happened: "Page not found", "You don't have access to this page", "Something went wrong", "Down for maintenance". It is the `h1.empty-title` of a standalone page, and the `<title>` of the document is the same text ("Page not found · Acme"). The subtitle is one sentence about what the user can do. No "Oops", no "We are sorry", and never a hint that the user did something wrong.
- 404 and 403 have one `btn-primary` "Go to" with the name of the start page, without an icon. 500 and 503 have a `btn-primary` "Try again" that reloads the page and a plain `btn` "Go to dashboard", in a `btn-list justify-content-center`. Maintenance has no button.
- The maintenance page says when the app is back, if that is known: "We'll be back by 2:00 PM UTC." with the time in a `<time datetime>`. A link to a status page goes below it as a plain link, only if such a page exists.
- No exception message and no stack trace. When the server returns an id for the error, it goes below the buttons as `p.text-secondary.small` "Error ID: `<code>…</code>`", so the user can give it to support.
- The page returns the real HTTP status: 404, 403, 500 or 503.
