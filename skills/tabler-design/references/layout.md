# Page composition

Each recipe below is the content of `.page-wrapper`: a page header and a page body. The navbar or sidebar around it is in `https://docs.tabler.io/ui/layout/page-layouts.md`. Each recipe matches a page of the live demo, so open that page when you need more detail.

## Rules for every page

- `.page-header` holds one `.container-xl` with one `.row.g-2.align-items-center`: the title in `.col`, the actions in `.col-auto.ms-auto` inside a `.btn-list`.
- The title is an `h1.page-title`. An optional `.page-pretitle` goes above it, an optional description below it as `div.text-secondary.mt-1`.
- One primary button per page header. Other actions are plain `btn`.
- `.page-body` holds one `.container-xl`, and in it one `.row.row-cards`, or a single card.
- Do not add margins or padding to `.page-header`, `.page-body` or the containers. The distances between navbar, header and body are built in.

## Column patterns

| Content | Columns |
| --- | --- |
| Four KPI cards | `col-sm-6 col-lg-3` each |
| Three equal cards | `col-md-6 col-lg-4` each |
| Two equal cards | `col-lg-6` each |
| Main content and a side column | `col-lg-8` and `col-lg-4` |
| A full-width table or chart | `col-12` |

Keep one pattern per row. A row of four KPI cards followed by a row of two charts reads as a dashboard; cards of five different widths do not.

## Recurring patterns

Several of these can be built in two ways that both render. Use the one given here, so every page of a project looks the same.

### Card title: header or body

- Put the title in a `.card-header` when the content below reaches the card edges (a table, a list group) or the card has actions.
- Put the title first in the `.card-body` when the content is text, a form or a chart. No header line is needed there.

### Controls above a table

- Search, filters and the main action of the table go in the `.card-header`, in `.card-actions`, as small controls.
- A second row is allowed only when the header already holds a title and actions: one `.card-body.border-bottom.py-3` between the header and the table, with small controls. This is the one place where a `py-*` on a card body is the pattern.

```html
<div class="card">
  <div class="card-header">
    <h2 class="card-title">Invoices</h2>
    <div class="card-actions btn-list">
      <input type="search" class="form-control form-control-sm" placeholder="Search" aria-label="Search invoices" />
      <a href="#" class="btn btn-sm btn-primary">New invoice</a>
    </div>
  </div>
  <div class="table-responsive">
    <table class="table card-table table-vcenter">
      <!-- rows; the row action is <a class="btn btn-sm">View</a> -->
    </table>
  </div>
</div>
```

### A group of cards with a title

When a page has several groups of cards, each group starts with a full-width column inside the same `.row.row-cards`. The classes bring their own margins.

```html
<div class="row row-cards">
  <div class="col-12">
    <h2 class="page-section-title">Revenue</h2>
    <p class="page-section-description">Money coming in this month.</p>
  </div>
  <div class="col-sm-6 col-lg-3">…</div>
</div>
```

Do not use a bare `<h2>` or a `.subheader` for this.

### Switching the view inside a card

- The same data in another range or view (day, week, month; chart or table): a `nav nav-segmented nav-sm` in `.card-actions`, next to the card title.
- Different content per tab (profile, activity, files): `nav nav-tabs card-header-tabs` in the `.card-header`.

### A list of settings with switches

A card of on/off settings is a `.list-group.list-group-flush`: the name and its description on the left, the switch on the right.

```html
<div class="list-group list-group-flush">
  <div class="list-group-item">
    <div class="row align-items-center">
      <div class="col">
        <div>Email notifications</div>
        <div class="text-secondary">Get an email when someone mentions you.</div>
      </div>
      <div class="col-auto">
        <label class="form-check form-switch m-0">
          <input class="form-check-input" type="checkbox" aria-label="Email notifications" />
        </label>
      </div>
    </div>
  </div>
</div>
```

A single switch among the fields of a form stays a `form-check form-switch` with its label after it.

### Modal footer

- Buttons sit at the end, the primary one last, the same as in a card footer: `<a class="btn">Cancel</a>` then `<a class="btn btn-primary">Save</a>`.
- Cancel is a plain `btn`, not `btn-link`.
- Only a destructive action that sits beside the main one (Delete next to Save) goes to the start, with `me-auto`.

### Confirmation

A confirmation or a result message with no form fields is a `modal-sm` with a `.modal-status` bar, a centred body and two buttons that share the width. This is the one exception to the modal footer above.

```html
<div class="modal-dialog modal-sm modal-dialog-centered">
  <div class="modal-content">
    <div class="modal-status bg-danger"></div>
    <div class="modal-body text-center py-4">
      <h3>Are you sure?</h3>
      <div class="text-secondary">This removes 84 files. It cannot be undone.</div>
    </div>
    <div class="modal-footer">
      <div class="w-100">
        <div class="row">
          <div class="col"><a href="#" class="btn w-100">Cancel</a></div>
          <div class="col"><a href="#" class="btn btn-danger w-100">Delete 84 items</a></div>
        </div>
      </div>
    </div>
  </div>
</div>
```

### Dropdown menus

Menu items have no icons by default. If one item of a menu has an icon, every item of that menu has one.

## Dashboard

Demo: `https://preview.tabler.io/index.html`

```html
<div class="page-header d-print-none">
  <div class="container-xl">
    <div class="row g-2 align-items-center">
      <div class="col">
        <div class="page-pretitle">Overview</div>
        <h1 class="page-title">Dashboard</h1>
      </div>
      <div class="col-auto ms-auto d-print-none">
        <div class="btn-list">
          <a href="#" class="btn">New view</a>
          <a href="#" class="btn btn-primary">Create new report</a>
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
                <span class="text-green d-inline-flex align-items-center lh-1">2%</span>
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

- `row-deck` makes the cards of one row equally high. Use it on dashboards, not on pages where cards have very different lengths.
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
          <a href="#" class="btn">Export</a>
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
              <th class="w-1"></th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="text-secondary">001401</td>
              <td>Design Works</td>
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
          <div class="card-footer bg-transparent mt-auto">
            <div class="btn-list justify-content-end">
              <button type="button" class="btn">Cancel</button>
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
- The actions are in `.card-footer`, aligned to the end, with the primary button last.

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
        <div class="text-secondary mt-1">Product designer, Warsaw</div>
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
              <div class="row align-items-center">
                <div class="col-auto"><span class="avatar">JL</span></div>
                <div class="col">
                  <div>Jeffie Lewzey commented on your post</div>
                  <div class="text-secondary">2 days ago</div>
                </div>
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
                <div class="datagrid">
                  <div class="datagrid-item">
                    <div class="datagrid-title">Location</div>
                    <div class="datagrid-content">Warsaw, Poland</div>
                  </div>
                </div>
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
- Label and value pairs are a `.datagrid`, not a table and not a list of paragraphs.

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

- This is the one page type without `.page-header` and `.page-body`: `.page.page-center` centres a `.container-tight`, and `py-4` is part of the pattern.
- The card is `card-md`; the heading inside it and the logo above it both get `mb-4`.
- The submit button is full width because the container is narrow.
