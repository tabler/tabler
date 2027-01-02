# Recurring patterns

Small pieces that return on every page: a card header, a table, a dialog, a card footer, a list. Several of them can be built in two ways that both render. Use the one given here, so every page of a project looks the same. Whole pages are in [layout.md](layout.md).

## Buttons

| Role | Class |
| --- | --- |
| The main action of a page, a form or a dialog | `btn btn-primary`, one per group |
| Any other action next to it | plain `btn` |
| "Skip" or "Back" in a wizard | `btn btn-link`, at the start of the footer |
| An action that deletes, before the confirmation | `btn btn-text theme-danger` |
| The button that really deletes, in the confirmation | `btn btn-danger` |

- Solid colour is only `btn-primary` and `btn-danger`. "Approve" and "Upgrade" are main actions: `btn-primary`, not `btn-success` or `btn-green`.
- No `btn-outline-*` next to a primary button. A third action that is not "Skip" or "Back" goes in a menu.
- An icon stands at the start of the button. At the end (`icon icon-end`) only an arrow that shows a direction ("Next") and the external-link icon of a button that opens another site in a new tab.
- A button with only an icon (`btn btn-icon`) is for a toolbar, a table or list row and `.card-actions`, always with an `aria-label` and a tooltip with the same text (see "Tooltips and popovers"). Actions of a page or a form have a text; the "more" menu of a page header is the exception.
- Separate actions are in a `.btn-list`. `.btn-group` is only for a previous/next pair and a button with an attached menu.
- A button that is working gets `btn-loading` and `disabled`. It keeps its width; do not swap the text for "Saving…" with a spinner.
- `w-100` is only for a narrow container: sign in, a `dialog-sm`, a pricing card. In a card of the page grid a button is as wide as its text.
- A button always has the default shape: no `btn-pill`, no `btn-square`.
- `btn-text` is used only with `theme-danger`. A quiet action with a text is a plain `btn`; a quiet action with an icon is `btn btn-action`.
- A button in a `.card-header` is never `btn-primary`: the main action of the view is in the page header. "New invoice" above a table in a card is a plain `btn btn-sm` with the plus icon.

Labels:

- The main action is a verb and a noun in sentence case: "Send invoice". A verb alone is enough only where the object is obvious: "Save", "Cancel", "Delete" in a confirmation that names the thing. Never "Submit", "OK", "Yes" or "No".
- The page button that opens a form is "New invoice". The button that saves that form is "Create invoice". "Add" is for attaching an existing thing to another one: "Add member".
- A label has at most three words and never wraps. The details go in the title of the dialog or in the text beside the button.
- "Close" is for a view with nothing to give up: a preview, a message. "Cancel" is for a form or an action that waits for a confirmation.
- In a wizard the next button is "Continue" with an arrow at the end. The last step names what happens, without an arrow: "Create workspace". Not "Next" and "Finish".
- Of two equal decisions ("Accept", "Decline") the one expected more often is `btn-primary`, the other a plain `btn`. Not a green and a red button.

Markup and states:

- A button that leads to a page is an `<a>`. A button that does something is `<button type="button">`. `type="submit"` is only for the button that saves a form. No `<a href="#">` for an action, and no `<button>` without a `type`.
- The submit button stays enabled when the form is empty or invalid; the errors show after the click. `disabled` is for a button that is working (with `btn-loading`) and for an action the user has no permission for.
- An on/off button ("Follow", "Following") stays a plain `btn`: the text and the icon change, and it carries `aria-pressed`. Not `btn-primary` for the pressed state.
- After a copy, the button itself changes to a check icon and "Copied" for two seconds. No toast.
- After a save that worked, show a toast ("Settings saved"). An alert above the form is for an error that belongs to no field. No "Saved" text in the footer.
- A toggle in a toolbar (bold, pin) is a `btn btn-icon` that gets `active` and `aria-pressed="true"` when it is on. Not `btn-primary`.
- Sign in with an external account is a plain `btn w-100` with the brand icon.

Menus, counts and small actions:

- Several related actions are one `btn menu-toggle`. A split button is only for the case where one of them is the clear default: "Export CSV" with other formats in the menu.
- A count on a button ("Filters" with three active) is a `badge theme-primary theme-subtle ms-2` inside the button. `badge-notification` is for notifications.
- A small icon-only action is `btn btn-action`: no border and no background. In a card header it keeps the default 40px, which is the one exception to small controls there. In a table or list row it is `btn btn-action btn-sm`.
- An action inside a sentence is a plain link, not a `btn btn-link`.
- When rows of a table are selected, the card header changes: the title becomes the count ("2 selected") and the filters become the actions, as `btn btn-sm`, with `btn-text theme-danger` for delete. Not a permanent "Actions" menu.
- A button attached to a field (`.input-group`) acts on the value of that field: copy, show the password. A button that sends the form ("Send invite", "Search") stands beside the field in a `.row.g-2` and can be `btn-primary`.
- A file is uploaded with the native `<input type="file" class="form-control">`. A dropzone is for a view whose main task is uploading: a gallery, an import. Do not build a button with a hidden input.
- Active filters get a `btn btn-sm` "Clear" next to them, shown only while a filter is set. Not a link and not an icon alone.
- A destructive action of a settings page ("Delete workspace") has its own card at the end of the page: a title, one sentence about what is lost, and a `btn btn-text theme-danger`. Not in the footer of the form next to "Save".
- On a phone the buttons of the page header stay beside the title and wrap under it when they do not fit. No separate full-width layout.

## Card title: header or body

- Put the title in a `.card-header` when the content below reaches the card edges (a table, a list group) or the card has actions.
- Put the title first in the `.card-body` when the content is text, a form or a chart. No header line is needed there.

## Controls above a table

- Search, filters and the add action of the table go in the `.card-header`, in `.card-actions`, as small controls. The add action is a plain `btn btn-sm`; `btn-primary` stays in the page header.
- A second row is allowed only when the header already holds a title and actions: one `.card-body.border-bottom.py-3` between the header and the table, with small controls. This is the one place where a `py-*` on a card body is the pattern.

```html
<div class="card">
  <div class="card-header">
    <h2 class="card-title">Invoices</h2>
    <div class="card-actions btn-list">
      <input type="search" class="form-control form-control-sm" placeholder="Search" aria-label="Search invoices" />
      <a href="#" class="btn btn-sm">New invoice</a>
    </div>
  </div>
  <div class="table-responsive">
    <table class="table card-table table-vcenter">
      <!-- rows; the row action is <a class="btn btn-sm">View</a> -->
    </table>
  </div>
</div>
```

## A table in a card

- The classes are always `table card-table table-vcenter`, in a `.table-responsive` directly in the card. `card-table` lines the first and the last column up with the card title.
- The first column names the row and stays in the text colour, together with numbers and statuses. Descriptive columns (client, date, email) are `fg-secondary`.
- Amounts, counts and percentages get `text-end` on the `td` and on the `th`.
- Dates, numbers of documents and amounts get `text-nowrap`. Descriptive text wraps. `text-nowrap` on the whole table is only for a wide data table that scrolls anyway.
- The actions column has a `th.w-1` with the label in a `visually-hidden` span, not a visible "Actions" header.
- Rows are separated by lines. `table-striped` is only for a wide table of numbers, and never together with `table-selectable`.
- A missing value is a dash: `<span class="fg-secondary">—</span>`. Do not leave the cell empty.

## A group of cards with a title

When a page has two or more groups of cards, each group starts with a full-width column inside the same `.row.row-cards`. The heading is an `h2.subheader`: small, uppercase and grey, so it stays below the page title and the card titles.

```html
<div class="row row-cards">
  <div class="col-12">
    <h2 class="subheader mb-0">Revenue</h2>
    <p class="page-section-description">Money coming in this month.</p>
  </div>
  <div class="sm:col-6 lg:col-3">…</div>
  <div class="col-12">
    <div class="d-flex align-items-baseline mt-3">
      <h2 class="subheader mb-0">Users</h2>
      <div class="ms-auto lh-1"><a href="#">View all</a></div>
    </div>
  </div>
  <div class="sm:col-6 lg:col-3">…</div>
</div>
```

- The first heading has no top margin, so the first group starts 24px under the page header like any page. Every later heading, or its row, has `mt-3`: 32px above it and 16px below.
- Only a page with two or more groups has section headings. A single group is named by the page title.
- A group with one card has no section heading. The card title is enough.
- The description is optional: one sentence in a `.page-section-description`. When one section of a page has it, every section has it.
- At most one action, a plain link such as "View all" at the end of the row. Buttons stay in the cards and in the page header.
- A count goes inside the heading as a `badge theme-secondary theme-subtle ms-2`, the same as beside a tab or a card title.
- No `hr` and no `hr-text` between groups. The distance and the heading separate them.
- A section heading spans the full width. Inside the columns of a page with a side column, the card titles are enough.
- The text is a noun in sentence case, at most three words. No icon, no colon and no full sentence.
- Heading levels: the page title is the `h1`, a section heading an `h2`, a card title under it an `h3`. On a page without sections the card title is the `h2`. The look does not change.
- Do not use `.page-section-title` here: it has the size and weight of the page title. Do not use a bare `<h2>`.

## Choice controls in a form

How many options there are, and whether they need a description, decides the control.

| Choice | Control |
| --- | --- |
| One of two to four short options | `form-selectgroup` with radios |
| One of several options that need a description (shipping, a plan, a payment method) | `form-selectgroup form-selectgroup-boxes` with a `form-selectgroup-check` |
| One of five to seven options | radios stacked in a `fieldset` |
| One of eight or more | `form-select` |
| Several of up to seven | checkboxes stacked in a `fieldset` |
| Several of eight or more | `select multiple` with `data-bs-toggle="combobox"` |
| A colour from a fixed palette | `form-colorinput` in a `row g-2` |
| A date | the Tabler datepicker in an `input-icon` |
| A setting that takes effect at once | `form-check form-switch` |

```html
<fieldset class="mb-3">
  <legend class="form-label">Shipping</legend>
  <div class="form-selectgroup form-selectgroup-boxes d-flex flex-column">
    <label class="form-selectgroup-item flex-fill">
      <input type="radio" name="shipping" value="standard" class="form-selectgroup-input" checked />
      <div class="form-selectgroup-label d-flex align-items-center p-3">
        <div class="me-3"><span class="form-selectgroup-check"></span></div>
        <div class="text-start">
          <div class="fw-medium">Standard</div>
          <div class="fg-secondary">3–5 business days · Free</div>
        </div>
      </div>
    </label>
  </div>
</fieldset>

<label class="form-check">
  <input class="form-check-input" type="checkbox" />
  <span class="form-check-label">Send me product updates</span>
</label>

<label class="form-label" for="due">Due date</label>
<div class="input-icon">
  <input type="text" class="form-control" id="due" data-bs-toggle="datepicker" />
  <span class="input-icon-addon"><!-- calendar icon --></span>
</div>
```

- A checkbox, a radio or a switch is a `label.form-check` around the `input` and a `span.form-check-label`. No `id` and `for` are needed.
- A group of radios always has one option checked from the start: the most common or the safest. Leave it empty only when the choice must be made on purpose; the field is then `required`.
- No `btn-check` in a `btn-group` for a value: buttons do things, a select group holds a value. No cards with `card-active` as options of a form.
- A switch acts at once: a list of settings without a Save button. A field of a form that is sent with a button, and an agreement ("I agree to the terms"), is a checkbox.
- A switch has the default size and one label that names the setting. No `form-switch-lg` and no `form-check-label-on` / `-off` pair: the switch itself shows the state.
- The label of a checkbox states what checking it turns on ("Send me product updates"), in sentence case, with no period. No negation ("Don't send…") and no instruction ("Check this box…").
- A free colour picker only where the product needs any colour (a theme, a brand colour).
- A date field has no placeholder. No `input type="date"`: it looks and formats differently in every browser.

## Tabs and segmented controls

These controls let the user pick one of a few things. Choose by what the choice changes:

| The choice changes | Control |
| --- | --- |
| The content: profile, activity, files | `nav nav-tabs card-header-tabs` in the `.card-header` |
| How the same data is shown: day, week, month; chart or table | `nav nav-segmented nav-sm` in `.card-actions`, next to the card title |
| Which part of the same data is shown: all, open, mine | quick-filter chips in the `.card-header`, right after the title (see Chips) |
| A value of a form | `form-selectgroup` |

`btn-group` is never a control for a choice.

Tabs:

- One style: `nav nav-tabs card-header-tabs`. No `nav-pills` and no `nav-underline` in a card.
- The tabs replace the card title: the header holds only the tabs.
- Two to five tabs. More means a side menu inside the card, as in the settings layout.
- A tab is text only: a noun in sentence case, one or two words. No icon.
- Tabs always belong to one card and stand at its top. They never switch the whole page: separate views of a page are separate pages in the navigation. No `nav-tabs-bottom`.
- A header with tabs has no `.card-actions` and no tab pushed to the end with `ms-auto`. An action stands in the content of the tab it belongs to.
- Do not show a tab the user cannot open. No `disabled` tab.
- A table in a tab stands in the `.tab-pane` outside `.card-body`, edge to edge, the same as in any card: `.table-responsive` with a `.table.card-table`.

Segmented controls:

- Two to four options, one word each. More options are a `form-select form-select-sm`.
- `nav-sm` in a card header, the default size in the content. `w-100` only in a narrow container.
- Options with only an icon are for a view switch (list, grid), each with an `aria-label` and a tooltip. Everything else has a text.

## A list of settings with switches

A card of on/off settings is a `.list-group.list-group-flush`: the name and its description in the content slot, the switch in the actions slot.

```html
<div class="list-group list-group-flush">
  <div class="list-group-item">
    <div class="list-group-item-content">
      <div class="list-group-item-title fw-medium">Email notifications</div>
      <div class="list-group-item-description">Get an email when someone mentions you.</div>
    </div>
    <div class="list-group-item-actions">
      <label class="form-check form-switch m-0">
        <input class="form-check-input" type="checkbox" aria-label="Email notifications" />
      </label>
    </div>
  </div>
</div>
```

A single switch among the fields of a form stays a `form-check form-switch` with its label after it.

## Dialog frame

- Every dialog is a `<dialog class="dialog dialog-blur">`, in the middle of the window. The header, the body and the footer are its direct children.
- The header holds the title and the close button, nothing else. A sentence that explains the dialog is the first paragraph of the body, as `fg-secondary`.
- Every dialog has a `.btn-close`. Without a header it is the first element of the `.dialog`, where it sits in the corner.

## A form in a dialog

- All fields go in one `.dialog-body`, 16px apart (`mb-3`), the same as in a card. Not `mb-4`.
- Up to six fields: one column in a default dialog. Seven or more: `dialog-lg` with two columns in a `.row.g-3`.
- The submit button is in the `.dialog-footer`, next to Cancel. A full-width button inside the body is for a `dialog-sm` only.
- A second `.dialog-body` (it draws a line) is for content of another kind than fields: a summary, a list of attachments. Not for the second half of the form.

## Dialog footer

- Buttons sit at the end, the primary one last, the same as in a card footer: `<a class="btn">Cancel</a>` then `<a class="btn btn-primary">Save</a>`.
- Cancel is a plain `btn`, not `btn-link`.
- Only a destructive action that sits beside the main one (Delete next to Save) goes to the start, with `me-auto`.

## Confirmation

A confirmation or a result message with no form fields is a `dialog-sm` with a `.dialog-status` bar, a centred body and two buttons that share the width. This is the one exception to the dialog footer above. A confirmation that has a field, such as typing the name of the thing to delete, is a form: a default dialog with a header, the field in the body and a `btn-danger` in the footer.

```html
<dialog class="dialog dialog-blur dialog-sm" id="delete-files" aria-labelledby="delete-files-title">
  <div class="dialog-status bg-danger"></div>
  <div class="dialog-body text-center py-4">
    <h3 id="delete-files-title">Are you sure?</h3>
    <div class="fg-secondary">This removes 84 files. It cannot be undone.</div>
  </div>
  <div class="dialog-footer">
    <div class="w-100">
      <div class="row">
        <div class="col"><button type="button" class="btn w-100" data-bs-dismiss="dialog">Cancel</button></div>
        <div class="col"><button type="button" class="btn btn-danger w-100">Delete 84 items</button></div>
      </div>
    </div>
  </div>
</dialog>
```

## Card footer

A footer closes a form (the submit row), a list (pagination, a link to the full list) or tells something about the data (when it was updated). It is always the plain `.card-footer`: no `bg-transparent`, no `card-footer-transparent`, no `mt-auto`. The card body stretches, so the footer is at the bottom of equal-height cards without help.

- A link to the full list: a plain link, at the start. `<div class="card-footer"><a href="#">View all invoices</a></div>`. Not centred, and not in the card header.
- A text about the data: `card-footer fg-secondary`, at the normal text size.
- A text and an action: `card-footer d-flex align-items-center`, the text first, `ms-auto` on the action.
- Buttons have the default size, in a `.btn-list.justify-content-end`.
- Two equal actions of a tile in a grid (a person, a contact: "Email" and "Profile") are `card-btn` links in a `d-flex` after the body. Everywhere else the footer holds a `.btn-list`.
- The one button of a card with content (not a form) goes in the `.card-body`, under the text, not in a footer. A `w-100` button in a footer is only for a narrow pricing card.

## KPI cards

A KPI is a stat card: a `div.subheader` label, the value as `.h1.mb-0`, the change beside it, and an optional `fg-secondary` line (see [sizing-density.md](sizing-density.md)). A row of compact counters, each about a different object, may use tiles with an icon instead.

```html
<div class="card card-sm">
  <div class="card-body">
    <div class="row align-items-center">
      <div class="col-auto">
        <span class="theme-primary theme-subtle avatar avatar-square"><!-- icon --></span>
      </div>
      <div class="col">
        <div class="subheader">Customers</div>
        <div class="h3 m-0">1,284</div>
      </div>
      <div class="col-auto">
        <span class="fg-success d-inline-flex align-items-center lh-1"><span class="visually-hidden">Increased by </span>12%<!-- icon --></span>
      </div>
    </div>
  </div>
</div>
```

- The stat card is the default. Tiles with an icon are only a compact row of counters above the rest of the page, each about a different object. One row holds one kind.
- The icon of a tile is a `theme-* theme-subtle avatar avatar-square`. Not a solid `bg-*` with `fg-white`.
- A tile separates the label and the value: `subheader`, then `h3 m-0`, the change in a `col-auto` at the end. Not the number written into the label ("132 Sales").
- At most four KPIs in a row, each with an `h1`. Six are two rows of three (`lg:col-4`), or the less important ones move to a table. Do not shrink the value to `h2` to fit more cards.
- A number is written in full with thousands separators up to 999,999. From a million it is abbreviated with one decimal, a capital letter and no space: "$2.4M", "1.9M".
- A short unit is part of the value, at the same size: "$4,300", "68%", "182 ms". A unit that is a word goes into the label: "Storage, GB".
- The comparison period is said once, short, in the `fg-secondary` line under the value: "vs last month".
- The colour of a change follows its meaning, the arrow its direction. Fewer errors is `fg-success` with a downward arrow; more churn is `fg-danger` with an upward one.
- A KPI with a target shows the value, then the target in `fg-secondary` ("75% of $10,000 goal") and a `progress progress-sm mt-2` with an `aria-label`.
- The label is a noun of one to three words, in sentence case, without "Total": "Users", "Active users". An abbreviation only when the product uses it everywhere (MRR).
- The label is a `div.subheader`, not a heading: it names a value, not a section of the page.

## Charts in a card

```html
<div class="card">
  <div class="card-body">
    <h3 class="card-title">Revenue</h3>
    <div class="legend-list mb-3">
      <span class="legend legend-primary"><span class="legend-dot"></span>Revenue</span>
      <span class="legend legend-secondary"><span class="legend-dot"></span>Last year</span>
    </div>
    <div class="chart-lg" data-tc-chart="line" data-tc-height="240" data-tc-legend="false" data-tc-title="Revenue, up 8% on last year">
      <script type="application/json">
        {
          "labels": ["Jan", "Feb", "Mar"],
          "series": [
            { "name": "Revenue", "color": "var(--tblr-primary)", "values": [37, 45, 52] },
            { "name": "Last year", "color": "var(--tblr-gray-400)", "values": [35, 41, 48] }
          ]
        }
      </script>
    </div>
  </div>
</div>
```

- A trend under the value of a KPI card has no axes. It stands outside the `card-body`, as the last child of the card, edge to edge, with `chart-sm`. A chart with axes needs its own card; it does not go into a small KPI card.
- A chart with axes stands in the `card-body` after the `card-title`.
- The legend is the Tabler `legend-list` in HTML, under the title and above the chart, aligned to the start: `legend-list mb-3`. Turn off the legend of the chart with `data-tc-legend="false"`.
- A chart with one series has no legend: the card title names it.
- A chart of parts of a whole is a donut in a `row align-items-center`: the donut in a `col-auto`, a `legend-list legend-list-vertical` with a `legend-value` per part in a `col`.
- A donut shows two to five parts. Six or more are a list of horizontal bars, sorted from the largest.
- One series is `primary`. The same series for the previous period is `gray-400`. Categories take the palette colours in a fixed order. Green and red only when they mean good and bad.
- The period of a small KPI card is a text `menu-toggle fg-secondary` at the end of the `subheader` row, with an `aria-label`. A chart card with a header uses a `nav-segmented nav-sm` in `.card-actions`.
- Every chart has a `data-tc-title` with its name and its conclusion, and no `role` or `aria-label` of its own ("Revenue, up 8% in the last 7 days"). The key number also stands as text in the card.
- A period without data shows "No data for this period" in `fg-secondary`, centred in the area of the chart and at its height, with no legend. No empty axes and no full empty state.

## Card variants

A card is the plain `card` with its border and the surface background. The modifiers below are the only ones an app page uses.

```html
<div class="row row-deck row-cards">
  <div class="md:col-6 lg:col-3">
    <a class="card card-link" href="#">
      <div class="card-body">
        <div class="fw-medium">Website redesign</div>
        <div class="fg-secondary">12 tasks · due Dec 20</div>
      </div>
    </a>
  </div>
</div>
```

- A card that leads to one place and holds no other control is an `a.card.card-link`. A card with buttons or several links inside has the link on its title only.
- `card-link` alone: its hover is a shadow. No `card-link-pop` and no `card-link-rotate`.
- Cards in one row share their height through `row-deck` on the row. No `h-100` on the card.
- A status is a `badge theme-* theme-subtle` with a text. A `card-status-top` strip may add the colour on a task board, never instead of the text. No `card-status-start` or `card-status-bottom`.
- The chosen card of a set (the current plan) is `card-active`; one that cannot be chosen is `card-inactive`. Do not build either from `border-primary`, `theme-primary theme-subtle` or `opacity-*`.
- The card background is always the surface. No `card-gradient`, `bg-primary`, `theme-* theme-subtle` or `bg-surface-secondary` on a card of an app page; colour comes from a badge or an icon. Gradients are for marketing pages.
- The frame is always the plain one. No `card-borderless`, `card-dashed` or `card-transparent`. An action that adds an item is a button in the page header, not an empty tile at the end of the grid.
- `card-stamp` is only for one `card-md` banner on a page. No `card-stacked` and no `card-rotate-*`.
- An image is a `card-img-top` in a fixed ratio shared by the whole grid, for example `ratio ratio-4x3`, so the images in a row have one height.

## Lists

- A list that fills a card is a `.list-group.list-group-flush` directly in the card, so the lines reach the card edges. `.divide-y` is for a list that is one of several blocks inside a `.card-body`.
- A row is built from the item slots, not from a `.row` with columns: `list-group-item-media` (avatar, icon, checkbox), `list-group-item-content` with `list-group-item-title` and `list-group-item-description`, `list-group-item-meta` (a time, a count), `list-group-item-actions` (buttons, a switch). Only the content slot is required. The slots bring the 16px gap, the grey description and the ellipsis.
- The title gets `fw-medium` when a description follows it.
- A row that leads to a page and has no other control is a link: `a.list-group-item.list-group-item-action`. A row with a button or a switch stays a `div`, with a `fg-reset` link on the title.
- Actions are always visible. `list-group-hoverable` hides the actions slot until the pointer is over the row, so use it only on a list without that slot, or put `show` on the slot.
- A time or a count at the end is plain text in the meta slot. A badge there is only for a status (`badge theme-* theme-subtle` with a text) or a number of unread items.
- Groups inside one list (letters, dates) are `div.list-group-header` between the items. Use separate cards only when each group has its own actions.
- A list to pick from: each item is a `label.list-group-item` with a `form-check-input m-0` in the media slot, so the whole row is the target.
- A static list is `ul.list-group` with `li` items. A list of links or buttons is a `div.list-group`.
- A long list in a dashboard card shows five items and a "View all" link in the card footer. A fixed height with `overflow-auto` is only for a side panel that works as navigation: an inbox, a map.

```html
<div class="list-group list-group-flush">
  <a href="#" class="list-group-item list-group-item-action">
    <div class="list-group-item-media"><span class="avatar">PK</span></div>
    <div class="list-group-item-content">
      <div class="list-group-item-title fw-medium">Paweł Kuna</div>
      <div class="list-group-item-description">UI designer</div>
    </div>
    <div class="list-group-item-meta">2h</div>
  </a>
</div>
```

## Accordions

- An accordion is for content that is read one piece at a time and can be skipped: an FAQ, help, rarely used "Advanced options". Not for the main content of a page, and not for fields that have to be filled in.
- In a card it is an `accordion-flush` placed directly in `.card`, outside `.card-body`, like a `list-group-flush`. Outside a card it is the default `accordion`. No `accordion-gap` and no `accordion-inverted`.
- The toggle is the default chevron at the end of the row. No `accordion-button-toggle-plus`, and no `accordion-button-icon` before the title: text only, as in tabs.
- Items open independently: no shared `name` on the items. The reader can compare two answers, and the page does not jump when an item above closes.
- All items start closed. Only the item a link points to (an anchor) starts open.
- An item is a `details` and its `accordion-header` is the `summary`. The browser handles the keyboard and the open state, so no `button`, no `data-bs-toggle` and no `aria-expanded`. The heading is the title of the group (`h2` in the `card-header`).
- An FAQ page is a `row-cards` with one card per group of questions: the group name in the `card-header`, an `accordion-flush` under it. No numbered sections.

```html
<div class="card">
  <div class="card-header"><h2 class="card-title">Billing</h2></div>
  <div class="accordion accordion-flush">
    <details class="accordion-item" id="faq-billing-1">
      <summary class="accordion-header">
        How do I change my plan?
        <span class="accordion-icon"><!-- chevron-down icon --></span>
      </summary>
      <div class="accordion-body">Open Billing, choose a plan and confirm.</div>
    </details>
  </div>
</div>
```

## Pagination

Under a table the pagination sits in a `.card-footer.d-flex.align-items-center`: the "Showing 1 to 20 of 328 entries" text first, then `ul.pagination.m-0.ms-auto`. Previous and next are arrows only, each with an `aria-label`.

A table and a list of records are always paginated. "Load more" is only for a stream (activity, comments): a `btn w-100` in the `.card-footer`.

## Progress

- A bar is `progress progress-sm` (4px) everywhere in the content of an app. The default 8px is for a bar that is the main content of the view: an upload, an import. No `progress-lg`, no `progress-xl` and no `h-*` on a bar.
- A bar that stands alone has a row above it: the name at the start, the value in `fg-secondary` at the end, `mb-2`. In a table or list row the value stands beside the bar.
- A limit shows amounts with the unit: "3.8 of 10 GB". The progress of a task shows a percentage.
- The bar is a plain `progress-bar`, which is already the primary colour. No `bg-primary`.
- The colour changes only for a limit: `bg-yellow` from 90%, `bg-red` at 100%. The progress of a task is always primary; green does not mean "going well".
- No `progress-bar-striped` and no `progress-bar-animated`.
- When the duration of an operation is unknown (generating a report, importing a file), show a `progress progress-sm` with a `progress-bar-indeterminate`. Content that loads is a skeleton, see Loading. A button uses `btn-loading`. A spinner with a text is not a pattern.
- `card-progress` is only for a card that stands for one thing with one progress: a project, a task. The value is also a text in the card ("12 of 32 tasks done").
- Parts of one total are one `progress progress-separated` with a legend under it. Separate bars are for values that do not add up to a whole.
- `progressbg` is only for a ranking, where the bars compare the rows (countries, pages), with `theme-primary theme-subtle`. Not for the progress of a task.
- A finished task shows a `badge theme-success theme-subtle` "Done" in place of the bar, not a full bar with "100%".
- The `aria-label` of a bar names what it measures ("Storage used"); the value comes from `aria-valuenow`. Do not repeat it in a `visually-hidden` span.

```html
<div class="d-flex justify-content-between mb-2">
  <div>Storage</div>
  <div class="fg-secondary">3.8 of 10 GB</div>
</div>
<div class="progress progress-sm">
  <div class="progress-bar" style="width: 38%" role="progressbar" aria-label="Storage used" aria-valuenow="38" aria-valuemin="0" aria-valuemax="100"></div>
</div>
```

The steps of a wizard are a `progress-steps` at the top of the card, in one row with the step count: "Step 2 of 4" in `fg-secondary` at the start, the `progress-steps` in a `col-3` at the end, and the title of the step under that row. The steps before the current one and the current one have `bg-primary`. No bar with "Step 2 of 4" in the footer.

```html
<div class="card-body">
  <div class="row align-items-center mb-3">
    <div class="col fg-secondary">Step 2 of 4</div>
    <div class="col-3">
      <ol class="progress-steps">
        <li class="progress-steps-item bg-primary"><span class="visually-hidden">Step 1</span></li>
        <li class="progress-steps-item bg-primary" aria-current="step"><span class="visually-hidden">Step 2</span></li>
        <li class="progress-steps-item"><span class="visually-hidden">Step 3</span></li>
        <li class="progress-steps-item"><span class="visually-hidden">Step 4</span></li>
      </ol>
    </div>
  </div>
  <h2 class="card-title">Name your workspace</h2>
  <!-- fields -->
</div>
```

## Steps and timelines

### Steps

- A `stepper` shows a process with named stages (an order, a ticket, a deployment) when what is still left matters. When only the current stage matters, a `badge` with its name is enough.
- Horizontal in a wide card, `stepper-horizontal w-100`: up to five stages, each named in one or two words. Vertical, the default, in a narrow column, or when each stage has a date or a description.
- The default colour. No `stepper-green` or other colour classes: the colour adds nothing to the state of a step.
- Dots, `stepper-dots`. Not the numbers: the names already give the order.
- The list is an `ol.stepper` with an `aria-label`. Every done step and the current one have `active`, and the current one has `aria-current="step"`.
- Not `steps` and `step-item`: they are the old, deprecated version.
- A checkout or another flow of several screens is a wizard: `progress-steps` with "Step 2 of 3" (see Progress), the name of the stage as the card title. Not a numbered `stepper`, not `breadcrumb-arrows`.

```html
<ol class="stepper stepper-horizontal stepper-dots w-100" aria-label="Order status">
  <li class="stepper-item active">Placed</li>
  <li class="stepper-item active">Packed</li>
  <li class="stepper-item active" aria-current="step">Shipped</li>
  <li class="stepper-item">Delivered</li>
</ol>
```

### Timelines

- An activity feed ("who did what", across many records) is a list in a card: a `list-group list-group-flush` with avatars, see Lists. A `timeline` is only for the history of one record (an invoice, an order), when its events have a description.
- The timeline sits in one card with a title. Each event is a plain `div.timeline-event-card`, not a `card` of its own.
- The icon is grey by default. `theme-success theme-subtle` or `theme-danger theme-subtle` on `timeline-event-icon` only for an event that means something (a payment received, a payment failed). No solid colours, no brand colours.
- The event title and its time share one `d-flex`: the title `fw-medium`, the time `ms-auto fg-secondary text-nowrap ps-2`. The description is `fg-secondary` under it. No heading and no `float-end`.
- Time is relative up to seven days ("2 hours ago", "Yesterday"), then a date ("Dec 1", with the year when it is not the current one). It is always a `<time datetime="…">`, with a tooltip that gives the full date (see Dates, times and numbers).

```html
<div class="card">
  <div class="card-header"><h2 class="card-title">Invoice history</h2></div>
  <div class="card-body">
    <ul class="timeline">
      <li class="timeline-event">
        <div class="timeline-event-icon theme-success theme-subtle"><!-- icon --></div>
        <div class="timeline-event-card">
          <div class="d-flex">
            <div class="fw-medium">Payment received</div>
            <time class="ms-auto fg-secondary text-nowrap ps-2" datetime="2026-12-05T10:12">2 hours ago</time>
          </div>
          <div class="fg-secondary">$8,400.00 by bank transfer.</div>
        </div>
      </li>
      <li class="timeline-event">
        <div class="timeline-event-icon"><!-- icon --></div>
        <div class="timeline-event-card">
          <div class="d-flex">
            <div class="fw-medium">Reminder sent</div>
            <time class="ms-auto fg-secondary text-nowrap ps-2" datetime="2026-12-03">Dec 3</time>
          </div>
          <div class="fg-secondary">Sent to billing@skyline.example.</div>
        </div>
      </li>
    </ul>
  </div>
</div>
```

## Loading

- Content whose shape is known (a list, a table, a card) loads as a skeleton built from `.placeholder`. The indeterminate progress bar is for an operation (generating, importing) and for the start of the app. No spinner in the middle of a card.
- The container of a skeleton has `placeholder-glow`. No `placeholder-wave`.
- A skeleton follows the weight of the text: a `placeholder` for a title, a `placeholder placeholder-xs` for a description. Widths come from `col-*` and differ from row to row. Not equal full-width bars.
- What is known is real from the start: the card title, the actions, the head of a table, the label of a stat. The skeleton stands only where the data will be. No `btn … placeholder`.
- A table that loads for the first time keeps its real `thead` and shows rows with a `placeholder` in each cell. A row of the skeleton has the height of a real row.
- Three to five rows of skeleton, whatever the page size.
- A stat card keeps its label and has a `placeholder` inside the `.h1` of the value, so the line keeps its height.
- A skeleton of an image or an avatar has the size of the real one: `avatar placeholder`, `ratio ratio-21x9 card-img-top placeholder`.
- When a table that already shows rows loads again (another page, a sort, a filter), the old rows stay and are dimmed: `dimmer active` with a `.loader`, the table in the `.dimmer-content`. A skeleton is only for the first load.
- A field that loads suggestions shows a `spinner-border spinner-border-sm fg-secondary` in its `.input-icon-addon`. This is the only place for a spinner.
- `text-shimmer` and `animated-dots` are for content that is being made right now: an answer of an assistant, someone typing. Not for loading data.
- A page loader (logo, a line of text, the indeterminate bar) is only for the start of the app. Going from page to page shows the real page header and skeletons of the cards.
- When loading fails, the place of the content shows an `.empty` with a title, one sentence and a plain `btn` "Try again", without an icon. An alert is for an error where the content is still on the screen.
- The skeleton has `aria-hidden="true"` and its card has `aria-busy="true"` until the data is there.

```html
<div class="card" aria-busy="true">
  <div class="card-header">
    <h2 class="card-title">Team</h2>
  </div>
  <div class="list-group list-group-flush placeholder-glow" aria-hidden="true">
    <div class="list-group-item">
      <div class="list-group-item-media"><span class="avatar placeholder"></span></div>
      <div class="list-group-item-content">
        <div class="placeholder col-7"></div>
        <div class="placeholder placeholder-xs col-8"></div>
      </div>
    </div>
    <!-- two to four more rows, with other widths -->
  </div>
</div>
```

## Drawer

- A drawer is for content beside which the page should stay visible: filters, the preview of a row. A decision or a short form is a dialog. A long form gets its own page.
- Content of the page opens from the end: `drawer-end`. `drawer-start` is only for navigation. No `drawer-top` and no `drawer-bottom` in an app.
- Every panel is floating: `drawer drawer-end drawer-floating`. It stands off the edges and has rounded corners.
- Two widths: the default 400px, and `drawer-narrow` (320px) for a panel that holds only controls, such as filters. No `w-50` and no custom width.
- A panel always has a `.drawer-header` with an `h2.drawer-title` that names the thing ("INV-001401", "Filters") and a `btn-close`.
- Buttons are in a `.drawer-footer`, in a `.btn-list.justify-content-end`, the primary one last, the same as in a dialog. Not full width and not at the end of the body.
- Fields stand directly in the `.drawer-body`. A section starts with an `h3.subheader.mb-3`, and every section after the first adds `mt-4`. No cards in a panel.
- A panel keeps its backdrop. No `data-bs-backdrop="false"`.
- Filters in a panel apply on "Apply": "Clear" and "Apply" are in the footer and the panel closes after applying. Filters in a card header still apply at once.
- The preview of a row shows facts only: a `datagrid` in one column, and one action in the footer that leads to the full page ("Open invoice"). Editing happens on the page or in a dialog.
- Above a panel only a confirmation dialog may open. No second panel, and no form in a dialog over a panel.
- Below `lg` a column of filters becomes a panel: `lg:drawer drawer-end drawer-floating`, opened by a "Filters" button in the page header.

```html
<div class="drawer drawer-end drawer-floating drawer-narrow" tabindex="-1" role="dialog" id="filters" aria-labelledby="filters-title">
  <div class="drawer-header">
    <h2 class="drawer-title" id="filters-title">Filters</h2>
    <button type="button" class="btn-close" data-bs-dismiss="drawer" aria-label="Close"></button>
  </div>
  <div class="drawer-body">
    <div class="mb-3">
      <label class="form-label" for="filter-status">Status</label>
      <select class="form-select" id="filter-status">…</select>
    </div>
  </div>
  <div class="drawer-footer">
    <div class="btn-list justify-content-end">
      <button type="button" class="btn">Clear</button>
      <button type="submit" class="btn btn-primary">Apply</button>
    </div>
  </div>
</div>
```

## Alerts

- There are three types: `alert-danger` (something does not work), `alert-warning` (something will stop working soon) and `alert-info` (worth knowing). No `alert-success`: a success is a toast. No palette colours.
- An alert always has an `.alert-icon`, fixed for its type: `alert-circle` for danger, `alert-triangle` for warning, `info-circle` for info.
- By default an alert is one sentence without a title. Add an `.alert-heading` and an `.alert-description` only when a second sentence is needed to say what to do.
- The text says what happened and what to do, in a sentence with a full stop. No "Error!" title and no exclamation marks.
- The action is one `.alert-action`: an underlined link after the text. No button in an alert.
- Only an `alert-info` can be closed (`alert-dismissible` with a `btn-close`). A danger or warning alert stays until its cause is gone.
- Use the default look. `alert-important` is only for the state of the whole service (an outage, read-only mode), at most one on a page. No `alert-minor`.
- An alert about the whole page is the first thing in the page body, before the `.row-cards`. Its built-in margin gives the 16px to the cards. Not a banner above the page header and not inside a card.
- An alert about one card is the first child of its `.card-body`.
- An alert is as wide as the content it is about. Above a form in a `lg:col-8` it stands in the same column.
- One alert per page or card. Several reasons are a `ul.alert-list` inside one alert.
- In a form, an error of a field stands only at the field (`invalid-feedback`). An alert is for an error with no field: the server, a missing permission. No "Fix 1 error" summary.
- `role="alert"` for danger and warning, `role="status"` for info.

```html
<div class="alert alert-warning" role="alert">
  <div class="alert-icon"><!-- alert-triangle icon --></div>
  Your trial ends in 3 days.
  <a href="#" class="alert-action">Add payment method</a>
</div>
```

## Toasts

- A toast confirms an action whose result is not visible on the screen: settings saved, an invoice sent, an export started. A new row in a table, a changed badge or a flipped switch needs no toast.
- A toast never carries an error. It disappears, and an error has to stay: use an alert or the `invalid-feedback` of the field.
- A toast is a `.toast-body` with one phrase and a `btn-close`, in one `d-flex` row. No `.toast-header`.
- The text is the thing and what happened to it, at most four words, without a full stop: "Invoice sent", "Settings saved". No "successfully".
- A toast is neutral: no `toast-success` or another colour class, and no icon.
- Toasts stand in a `.toast-container.position-fixed.bottom-0.end-0.p-3`. At most three at a time, the newest at the bottom.
- A toast hides by itself after the default 5 seconds and always has a `btn-close` too. No `data-bs-autohide="false"`.
- At most one action, a plain link after the text: "Undo" after an action that can be reversed (archive, move). Deleting still goes through a confirmation.
- A toast keeps the default width. No `w-auto` and no custom width.
- A toast with a `.toast-header` (avatar, name, time) is only for a live event from a person: a new message, a mention. It may stay until it is closed. The lasting record is in the notifications menu.
- `role="status" aria-live="polite" aria-atomic="true"`. Never `role="alert"`.

```html
<div class="toast-container position-fixed bottom-0 end-0 p-3">
  <div class="toast" role="status" aria-live="polite" aria-atomic="true">
    <div class="d-flex">
      <div class="toast-body">Invoice archived <a href="#" class="ms-2">Undo</a></div>
      <button type="button" class="btn-close me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
    </div>
  </div>
</div>
```

## Badges

- A status is a `badge theme-* theme-subtle` with a text. A category or a piece of metadata ("Remote", "Design") is a plain `badge` without a colour. A solid colour is only for notifications.
- A status uses the names of meanings, and only these five: `theme-success theme-subtle` (done, paid, active), `theme-warning theme-subtle` (waiting), `theme-danger theme-subtle` (failed, overdue), `theme-info theme-subtle` (in progress, sent) and `theme-secondary theme-subtle` (draft, inactive, archived). When there are more statuses, some share a colour and the text tells them apart. Palette names (`theme-azure theme-subtle`) are only for categories.
- The label is in sentence case and has one or two words: "Paid", "Awaiting payment". No capitals and no all-lowercase.
- No icon in a badge.
- A badge always has the default size and shape: no `badge-sm`, `badge-lg`, `badge-pill`, `badge-outline` or `badge-blink`.
- A badge is a `<span>` and is never a link. Filtering belongs to the controls above the table.
- A badge is read-only. A `chip` is a value the user added and can remove (an active filter, a label), always with its `chip-dismiss` (see Chips).
- A table cell shows at most two badges in a `.badge-list`; the rest is a "+3" in `fg-secondary`.
- A count beside a tab or a title is the number alone in a `badge theme-secondary theme-subtle ms-2`. `theme-primary theme-subtle` is for new or unread items. No word in the badge ("4 new") and no number in brackets.
- A count of notifications or unread items stops at "99+". A count of records shows the whole number.
- "New" or "Popular" is a `badge theme-primary theme-subtle ms-2` beside the title. A `ribbon` is only for a pricing card and marketing pages.
- An empty badge has two uses: unread notifications on a navbar icon, and presence on an avatar, as `<span class="badge bg-success"></span>` inside the `.avatar` (online, away). Nothing else.

## Chips

- A chip with a dismiss button is a value the user can remove in place: an active filter, an applied code, a label on a record. Anything read-only is a `badge`.
- Picking several values from a list is a combobox with `multiple`; it draws the chips itself. Do not build a text field with a hand-made `chip-list` for values from a list.
- The combobox keeps the default `data-bs-tags-overflow="count"`, which shows "+3" and keeps the field one line high. Use `wrap` only in a form where every chosen value has to be visible and there are only a few.
- A value the user types (keywords, custom labels) is a field and an "Add" button in a `.row.g-2`, with the added values in a `chip-list mt-2` under it. No chips inside the text field.
- A chip is text only. An image is allowed for a person and a flag for a country (`chip-img`, `chip-flag`). No colour dots, no `chip-icon`, no `chip-badge`, no `chip-payment`.
- Active filters above a table are a row under the card header: a `chip-list` of "Name: value" chips ("Status: Paid") and a `btn btn-link btn-sm` "Clear all" at the end. The row is not there when no filter is active.
- A chip is never dragged. Items whose order changes are a `list-group` with a handle.
- The markup is a `span.chip` in a `div.chip-list`: the text, then a `button.chip-dismiss` with `data-bs-dismiss="chip"`, an inline "x" icon and `aria-label="Remove {value}"`. A click removes the chip at once, without a confirmation, and moves the focus to the next one; the page updates its state on the `closed.bs.chip` event.
- A value the user cannot remove has no dismiss button. No `.disabled` chip.
- A chip with a dismiss button is never a link or a button.
- `.tag`, `.tag-*` and `.tag-list` are deprecated aliases of the chip classes. Never write them.

```html
<div class="card-body border-bottom py-2">
  <div class="d-flex flex-wrap align-items-center gap-2">
    <div class="chip-list">
      <span class="chip">
        Status: Paid
        <button type="button" class="chip-dismiss" data-bs-dismiss="chip" aria-label="Remove Status: Paid">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6l-12 12" /><path d="M6 6l12 12" /></svg>
        </button>
      </span>
      <span class="chip">
        Customer: Skyline Retail
        <button type="button" class="chip-dismiss" data-bs-dismiss="chip" aria-label="Remove Customer: Skyline Retail">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6l-12 12" /><path d="M6 6l12 12" /></svg>
        </button>
      </span>
    </div>
    <button type="button" class="btn btn-link btn-sm">Clear all</button>
  </div>
</div>
```

Quick filters:

- A row of quick filters narrows a list or a table to a part of the same data ("All", "Open", "Closed", "Mine"). It is a `chip-list` of `button.chip` in the `.card-header`, right after the title. The `.card-actions` stay for a `nav-segmented` and buttons.
- Exactly one chip is on, marked with `.active` and `aria-pressed="true"`; the others have `aria-pressed="false"`. The first chip is "All".
- Filters that combine with each other belong in the filter drawer, and their values show in the row of active filters.
- A value of a form is never a chip: it is a `form-selectgroup form-selectgroup-pills`, with checkboxes when several can be on and radios when only one can. No `chip-check`.

```html
<div class="card-header">
  <h3 class="card-title">Tickets</h3>
  <div class="chip-list ms-3">
    <button type="button" class="chip active" aria-pressed="true">All</button>
    <button type="button" class="chip" aria-pressed="false">Open</button>
    <button type="button" class="chip" aria-pressed="false">Closed</button>
    <button type="button" class="chip" aria-pressed="false">Mine</button>
  </div>
</div>
```

Link chips:

- An `a.chip` is only a keyword that opens a list filtered by it, such as the topics of an article. It has no dismiss button.
- An action is a `btn`, not a chip: "Add filter" is a `btn btn-sm`.

## Tooltips and popovers

A tooltip names a thing that shows no name. A popover explains, on click, something that does not fit next to a field.

```html
<button type="button" class="btn btn-action" aria-label="Copy link" data-bs-toggle="tooltip" title="Copy link">
  <!-- icon -->
</button>

<label class="form-label" for="zip">
  ZIP code
  <button type="button" class="form-help ms-1" aria-label="More about ZIP codes" data-bs-toggle="popover" data-bs-html="true"
    data-bs-content="<p>Use the US or Canadian format. A ZIP+4 code finds the address more precisely.</p><p class='mb-0'><a href='#'>Look up a ZIP code</a></p>">?</button>
</label>
```

- A control with only an icon has an `aria-label` and a tooltip with the same text: `data-bs-toggle="tooltip"` and `title`. A plain `title` without the tooltip is not enough: it appears late, only under the mouse and never on keyboard focus.
- A tooltip goes only where no name is visible: an icon-only control, an avatar in an `avatar-list`, an abbreviation in `abbr`, a data mark. Not on a button with a text and not on plain text.
- The text of a tooltip is one to four words with no period, a verb for an action ("Copy link"), and the same as the `aria-label`. Plain text only: no `data-bs-html`.
- No `data-bs-placement`. The tooltip stands above the element and moves below it near the top edge of the window, in a navbar too.
- A data mark (a tracking block, a chart point, a stacked avatar) may have a tooltip without being focusable, when the same information stands next to it as text ("99.7% uptime, 1 incident in 30 days"). Do not give each mark a `tabindex`.
- A disabled action shows its reason as visible text next to it, for example a `fg-secondary` line at the start of the card footer. Only an icon-only button in a toolbar gets a tooltip, on a `span.d-inline-block` with `tabindex="0"` around the disabled button.
- The hint of a field is a `.form-text` under it. A `.form-help` with a popover is only for extra detail that the user does not need to fill the field in: two sentences or more, or a link.
- A popover opens on click: no `data-bs-trigger`. Its content is a `popover-body` only, with one or two short paragraphs and at most one link at the end; no title.
- A popover only explains. A menu of actions is a `menu`, a form is a dialog.

## Facts in a datagrid

Label and value pairs of one record (an invoice, a customer, a server) are a `datagrid`.

```html
<div class="card">
  <div class="card-header">
    <h3 class="card-title">Invoice</h3>
    <div class="card-actions">
      <button type="button" class="btn btn-sm">Edit</button>
    </div>
  </div>
  <div class="card-body">
    <dl class="datagrid">
      <div class="datagrid-item">
        <dt class="datagrid-title">Customer</dt>
        <dd class="datagrid-content"><a href="#">Skyline Retail</a></dd>
      </div>
      <div class="datagrid-item">
        <dt class="datagrid-title">Status</dt>
        <dd class="datagrid-content"><span class="badge theme-green theme-subtle">Paid</span></dd>
      </div>
      <div class="datagrid-item">
        <dt class="datagrid-title">Owner</dt>
        <dd class="datagrid-content">
          <div class="d-flex align-items-center">
            <span class="avatar avatar-xs me-2" style="background-image: url(...)"></span>
            Paweł Kuna
          </div>
        </dd>
      </div>
      <div class="datagrid-item">
        <dt class="datagrid-title">Paid on</dt>
        <dd class="datagrid-content"><span class="fg-secondary">—</span></dd>
      </div>
    </dl>
  </div>
</div>
```

- The markup is a `dl.datagrid`. Each pair is a `div.datagrid-item` with a `dt.datagrid-title` and a `dd.datagrid-content`, so a screen reader announces the pairs.
- The label stands above the value: a plain `datagrid`. `datagrid-horizontal` is only for one column of long values (an address, a description) in a card at least half the page wide.
- A plain `datagrid` fits as many columns of at least 240px as the card allows, and becomes one column in a side card or on a phone. Do not add `datagrid-cols-2`, `-3` or `-4`: they have no breakpoints and squeeze the columns on a small screen. `datagrid-cols-1` is for facts that must stay in one column in a wide card.
- Keep the built-in 24px between the items. Do not change `--tblr-datagrid-padding` or another datagrid variable in a `style` attribute.
- A value is read-only: text, a link, a badge, a person. No switch, checkbox, input or progress bar; write the state as text ("Enabled", "68%").
- A person is an `avatar avatar-xs me-2` and the name in a `d-flex align-items-center`. A larger avatar makes the item higher than its neighbours.
- A missing value keeps its item and shows `<span class="fg-secondary">—</span>`, the same as an empty table cell. Do not hide the item: the grid would change from record to record.
- A value that people copy (a key, an ID, a URL) is a `code.text-truncate` and a `btn btn-sm btn-icon btn-action` with `data-bs-toggle="clipboard"` and an `aria-label`, in a `d-flex align-items-center gap-2`. Other values have no button.
- A long value wraps. Do not put `text-truncate` on a fact: the datagrid is the one place that shows it in full. A string with no place to break (a hash, a token) gets `text-break`.
- All values have the same weight. No `strong` on one of them; a number that must stand out belongs to the page header or to a stat card.
- A label is a noun of one to three words, written in sentence case ("Payment method"), with no colon and no question. The component turns it into small capitals, so a long label is hard to read.
- Up to eight pairs are one datagrid. More are split into groups in the same card: each group has a `card-title`, the second and later ones a `card-title mt-4`.
- Editing is one "Edit" as `btn btn-sm` in `.card-actions`, which opens a dialog or the edit page. No pencil beside each value and no edit button in the footer.

## Dates, times and numbers

Write every value the way `Intl` formats it for `en-US`, so examples and real data look the same. The rules apply to tables, datagrids, cards and charts alike.

### Dates and times

- A date is "Jan 1, 2024": a short month, the day without a leading zero, the year (`dateStyle: "medium"`). Not "January 01, 2024", "1 Jan 2024", "2024-01-01" or "01/01/2024".
- A table and a datagrid always show the year. The year is left out only in an activity feed, a timeline and a notification, and only for a date in the current year: "Dec 1".
- A table and a datagrid show a date. An activity feed, a timeline, "Last seen" and a notification show a relative time.
- A relative time is in full words: "Just now", "5 minutes ago", "2 hours ago", "Yesterday", "3 days ago". After seven days it becomes a date. Not "2 hrs ago", "5 mins ago" or "2h".
- A relative time is a `<time datetime="…">` with a Tabler tooltip that gives the full date and time.
- A time is "9:30 AM"; with a date, "Jan 1, 2024, 9:30 AM". A 24-hour time with seconds is only for logs and other technical data.
- A range has an en dash with spaces, and writes the shared part once: "Jan 1 – 31, 2026", "Nov 24 – Dec 6, 2026", "Dec 28, 2025 – Jan 11, 2026".
- A date field is the Tabler datepicker in an `.input-icon` with a calendar icon, and no placeholder. It shows the date in the format of the browser language. Set `data-bs-date-format` only when the app needs one format for everyone.

```html
<time class="fg-secondary" datetime="2026-12-05T09:30" data-bs-toggle="tooltip" title="Dec 5, 2026, 9:30 AM">2 hours ago</time>
```

### Numbers and money

- A number from 1,000 up has a comma every three digits; the decimal mark is a dot: "1,284", "$1,200.00". Not "1200", and never "$1.800,00".
- An amount that is paid or to be paid (an invoice, a payment, a price in a cart) always has two decimals: "$49.00". A summary in a KPI or a chart has none: "$48,920".
- Every value in one column has the same number of decimals.
- "K" and "M" only in a KPI and on a chart axis, as `notation: "compact"` writes them: a capital letter, at most one decimal, no ".0": "339K", "46.2K", "1.9M". A table shows the full number.
- A percentage has no space before "%" and no decimals. Use one decimal only when the values differ by less than one point, such as a conversion rate: "2.4%".
- A missing value is `<span class="fg-secondary">—</span>`, in a table as in a datagrid. Not "N/A", "None", "-" or an empty cell.

## Empty state in a card

A card with nothing to show keeps its header and gets an `.empty` directly in the card: an `.empty-icon`, a title, one line of text and one primary button of the default size. Illustrations (`.empty-img`) are for a whole empty page: an error page (see [layout.md](layout.md)), a first run.

```html
<div class="card">
  <div class="card-header">
    <h2 class="card-title">Invoices</h2>
  </div>
  <div class="empty">
    <div class="empty-icon"><!-- icon --></div>
    <p class="empty-title">No invoices yet</p>
    <p class="empty-subtitle fg-secondary">Create your first invoice to see it here.</p>
    <div class="empty-action">
      <a href="#" class="btn btn-primary">New invoice</a>
    </div>
  </div>
</div>
```

## Menus

Menu items have no icons by default. If one item of a menu has an icon, every item of that menu has one.

A destructive item is `menu-item fg-danger`, the last one, after a `.menu-divider`. A menu with only two items has no divider.
