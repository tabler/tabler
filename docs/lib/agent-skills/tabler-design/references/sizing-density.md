# Sizes and density

Every sized element has a default with no size class. Start there, and change the size only for one of the reasons below. The exact values are in [tokens.md](tokens.md).

## Controls

Buttons, inputs and selects share one height ladder, so they line up when they sit in one row.

| Size | Height | Classes | Use it for |
| --- | --- | --- | --- |
| Small | 32px | `btn-sm`, `form-control-sm`, `form-select-sm` | every control in a card header, a toolbar over a table, an action inside a table row |
| Default | 40px | none | everything else |
| Large | 48px | `btn-lg`, `form-control-lg`, `form-select-lg` | the single main action of an auth, onboarding or marketing screen |
| Extra large | 56px | `btn-xl` | a marketing hero only |

- All controls in one row have the same size, including the button next to an input.
- All fields of one form have the same size. A form does not get denser field by field.
- A button with only an icon is `btn btn-icon`; it becomes a square of the same height. Give it an `aria-label`.
- Controls in a `.card-header` are always small: buttons, selects and search fields. The header keeps its height either way, but a 40px button there competes with the page action.
- One named action in a table row is `btn btn-sm`. A default `btn` makes every row 20px higher. Several actions per row become one `btn-action` that opens a menu.
- Full-width buttons (`w-100`) belong to narrow containers: an auth card, a modal on a phone, a sidebar. Not to a card in the page grid.

Incorrect:

```html
<div class="row g-2">
  <div class="col"><input type="text" class="form-control" /></div>
  <div class="col-auto"><button class="btn btn-sm btn-primary">Search</button></div>
</div>
```

Correct:

```html
<div class="row g-2">
  <div class="col"><input type="text" class="form-control" /></div>
  <div class="col-auto"><button class="btn btn-primary">Search</button></div>
</div>
```

## Icons

| Class | Size | Use it for |
| --- | --- | --- |
| `icon` | 20px | the default: buttons, navigation, list items, card actions |
| `icon icon-sm` | 16px | next to small text, inside a badge |
| `icon icon-inline` | 16px | in the middle of a sentence; it aligns to the text baseline |
| `icon icon-md` | 40px | a feature tile, a large status |
| `icon icon-lg` | 56px | an empty state, a confirmation modal |

- An icon inside `.btn`, `.dropdown-item`, `.nav-link` or `.avatar` takes its size and its gap from the parent. Write `class="icon"` and nothing else.
- Do not change the stroke width, and do not set `width` or `height` on the `<svg>`.
- An icon that carries meaning on its own needs a text alternative; a decorative one gets `aria-hidden="true"`.

## Avatars

| Class | Size | Use it for |
| --- | --- | --- |
| `avatar avatar-xs` | 20px | inline with a name in a table cell or a sentence |
| `avatar avatar-sm` | 32px | a dense list, a comment thread, the navbar user menu |
| `avatar` | 40px | a list row or table row with two lines of text |
| `avatar avatar-lg` | 48px | a card that presents one person |
| `avatar avatar-xl` | 80px | a profile header |
| `avatar avatar-2xl` | 112px | a profile cover |

Match the avatar to the height of the text block beside it: one line of text takes `avatar-xs` or `avatar-sm`, two lines take the default.

## Cards

| Class | Body padding | Use it for |
| --- | --- | --- |
| `card card-sm` | 16px | small repeated tiles: a KPI with an icon, a photo, a draggable item |
| `card` | 20px | the default for every card in the page grid |
| `card card-md` | 40px from `md` up | one focused card on a page: sign in, checkout, a banner |
| `card card-lg` | 32px from `md`, 64px from `lg` up | a document: FAQ, licence, terms, an invoice |

- All cards in one `.row-cards` have the same size class.
- Do not use `card-md` or `card-lg` to make a dashboard card "more spacious". Dashboards use the default.
- A stat card is a default card: a `.subheader` label, then the value as `.h1.mb-0`, then an optional `text-secondary` line. Use `.h3.m-0` for the value only in a `card-sm` tile that has an icon or an avatar beside it.
- A change next to the value is coloured text with an icon, `text-green d-inline-flex align-items-center lh-1`, on the same baseline as the value. Not a badge.

## Tables and lists

| Variant | Row height comes from | Use it for |
| --- | --- | --- |
| `table` | 12px cell padding | the default data table |
| `table table-sm` | 4px cell padding | a table of numbers with many rows, a table inside a narrow card |
| `list-group-item` | 16px vertical padding | a list of people, files, notifications |

- A table that fills a card is `table card-table` inside `.table-responsive`, placed directly in `.card`. Its first and last columns align with the card padding.
- Add `table-vcenter` as soon as a row holds an avatar, a button or a badge.
- Secondary columns get `text-secondary`. Numbers get `text-end`.
- A status in a row is a `badge bg-*-lt` with its text. When only a dot fits, use `.status-dot`; an empty `.badge` is not a dot.
- Do not change the padding of single cells. Choose `table` or `table-sm` for the whole table.

## Modals and containers

| Class | Width | Use it for |
| --- | --- | --- |
| `modal-sm` | 380px | a confirmation, a short message (see the confirmation pattern in `layout.md`) |
| none | 540px | a form with one column |
| `modal-lg` | 720px | a form with two columns |
| `modal-xl` | 1140px | a table or a preview |

| Class | Width | Use it for |
| --- | --- | --- |
| `container-tight` | 512px | sign in, sign up, a single short form |
| `container-narrow` | 990px | a reading page: terms, an article |
| `container-xl` | 1140px or 1320px | every app page |
| `container-fluid` | full | a tool that needs the whole screen: a map, a board, a wide table |

## Radius

Radius is part of each component. You should almost never write a radius class.

| Radius | Used by |
| --- | --- |
| 4px | small controls, `kbd` |
| 6px | default controls, badges, dropdowns, tooltips, toasts |
| 8px | cards, modals, popovers, large controls |

- Inside a rounded surface, a nested element has a smaller radius than the surface, never a larger one.
- An image at the top or bottom of a card uses `card-img-top` or `card-img-bottom`, which round only the outer corners.
- `rounded-circle` is for avatars and status dots. `rounded-pill` is for badges that must be pills (`badge-pill`). Neither is for buttons or cards.
- To change the radius of the whole interface set `data-bs-theme-radius` on `<html>`; do not override components one by one.

## Making a view denser

Change one thing for the whole view, in this order, and stop as soon as it fits:

1. Use `table-sm` for the table.
2. Use small controls in the toolbar above it.
3. Use `card-sm` for repeated tiles.
4. Reduce the number of columns shown, not the padding of cells.

Do not shrink text with `small` or `fs-*` to gain room, and do not remove the gutter of `.row-cards`.
