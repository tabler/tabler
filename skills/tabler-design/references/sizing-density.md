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
- A prefix or a unit that is part of the value (a URL prefix, a currency) is an `input-group input-group-flat`, so it sits inside the field. A plain `input-group` is for a button or a select attached to the field.
- A button with only an icon is `btn btn-icon`; it becomes a square of the same height. Give it an `aria-label`.
- Controls in a `.card-header` are always small: buttons, selects and search fields. The borderless `btn btn-action` is the exception and keeps its 40px. The header keeps its height either way, but a 40px button there competes with the page action.
- One named action in a table row is `btn btn-sm`. A default `btn` makes every row 20px higher. Several actions per row become one `btn btn-action btn-sm` that opens a menu.
- Full-width buttons (`w-100`) belong to narrow containers: an auth card, a modal on a phone, a sidebar. Not to a card in the page grid.

Incorrect:

```html
<div class="row g-2">
  <div class="col"><input type="text" class="form-control" /></div>
  <div class="col-auto"><button type="submit" class="btn btn-sm btn-primary">Search</button></div>
</div>
```

Correct:

```html
<div class="row g-2">
  <div class="col"><input type="text" class="form-control" /></div>
  <div class="col-auto"><button type="submit" class="btn btn-primary">Search</button></div>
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

### Avatar with text

| Text beside the avatar | Avatar | Gap | Vertical alignment |
| --- | --- | --- | --- |
| one line, in a table row | `avatar-xs` | 8px, `me-2` | centre |
| one line, in a list or a comment | `avatar-sm` | 8px | centre |
| a name and a description | `avatar` | 16px | centre |
| three lines or more, or text that wraps | `avatar` | 16px | top: no `align-items-*` |
| a name and a role, stacked and centred in a card | `avatar-xl` with `mb-3` | | |

- In a `.list-group` the pair is built from the item slots (see [patterns.md](patterns.md)): the avatar in `list-group-item-media`, the text in `list-group-item-content`. Outside a list group it is a `.row` with the avatar in `.col-auto` and the text in `.col`. Use `d-flex` with a margin on the avatar only inside a table cell or a sentence.
- The name is `fw-medium` when a description follows it, and plain when it stands alone. The description is `text-secondary` at the same size: no `small`, no `mt-n1`. Two lines are then exactly as high as the default avatar.
- Long text beside an avatar is cut, not wrapped. The list item slots do it themselves; in a `.row` put `text-truncate` on the text column and on each line. Wrap only text that has to be read in full, such as a comment: `align-items-start` on the item and `text-wrap` on the description.
- A person presented in a card: `card-body text-center`, `avatar avatar-xl mb-3`, the name as a heading with `m-0 mb-1`, the role as `text-secondary`.

```html
<div class="row align-items-center">
  <div class="col-auto"><span class="avatar">PK</span></div>
  <div class="col text-truncate">
    <div class="fw-medium text-truncate">Paweł Kuna</div>
    <div class="text-secondary text-truncate">UI Designer</div>
  </div>
  <div class="col-auto"><button type="button" class="btn btn-sm">Follow</button></div>
</div>
```

A person without a photo gets initials in the avatar. An icon in an avatar stands for something that is not a person: a file, a company without a logo, a stat tile.

## Cards

| Class | Body padding | Use it for |
| --- | --- | --- |
| `card card-sm` | 16px | small repeated tiles: a KPI with an icon, a photo, a draggable item |
| `card` | 20px | the default for every card in the page grid |
| `card card-md` | 40px from `md` up | one focused card on a page: sign in, checkout, a banner |
| `card card-lg` | 32px from `md`, 64px from `lg` up | a document: FAQ, licence, terms, an invoice |

- All cards in one `.row-cards` have the same size class.
- Do not use `card-md` or `card-lg` to make a dashboard card "more spacious". Dashboards use the default.
- A stat card is a default card: a `.subheader` label, then the value as `.h1.mb-0`, then an optional `text-secondary` line. Use `.h3.m-0` for the value only in a `card-sm` tile that has an icon or an avatar beside it. The rules for both are in [patterns.md](patterns.md).
- A change next to the value is coloured text with an icon, `text-success d-inline-flex align-items-center lh-1`, on the same baseline as the value, with a `visually-hidden` "Increased by" before it. A fall is `text-danger`, no change `text-secondary`. Not a badge, and not the palette names `text-green`, `text-red` or `text-muted`.

## Tables and lists

| Variant | Row height comes from | Use it for |
| --- | --- | --- |
| `table` | 12px cell padding | the default data table |
| `table table-sm` | 4px cell padding | a table of numbers with many rows, a table inside a narrow card |
| `list-group-item` | 16px vertical padding | a list of people, files, notifications |

- A table that fills a card is `table card-table` inside `.table-responsive`, placed directly in `.card`. Its first and last columns align with the card padding.
- Add `table-vcenter` as soon as a row holds an avatar, a button or a badge.
- Secondary columns get `text-secondary`. Numbers get `text-end`.
- The name of a row links to its detail page with `class="text-reset"`, so it reads as text. The link colour is for links that leave the row: an email address, an external URL.
- An avatar and its name share one cell: `d-flex align-items-center`, the avatar with `me-2`. Do not give the avatar its own column. With one line of text the avatar is `avatar-xs`, so the row keeps the height of a text row.
- A progress bar in a row is `progress progress-sm`, with the percentage as text beside it. The other rules for bars are in [patterns.md](patterns.md).
- A status in a row is a `badge bg-*-lt` with its text; an empty `.badge` is not a status. The other rules for badges are in [patterns.md](patterns.md).
- Do not change the padding of single cells. Choose `table` or `table-sm` for the whole table.

## Modals and containers

| Class | Width | Use it for |
| --- | --- | --- |
| `modal-sm` | 380px | a confirmation, a short message (see the confirmation pattern in [patterns.md](patterns.md)) |
| none | 540px | a form with one column |
| `modal-lg` | 720px | a form with two columns |
| `modal-xl` | 1140px | a table or a preview |

| Class | Width | Use it for |
| --- | --- | --- |
| `container-tight` | 512px | sign in, sign up, reset password |
| `container-narrow` | 990px | a reading page: terms, an article |
| `container-xl` | 1140px or 1320px | every app page |
| `container-fluid` | full | a tool that needs the whole screen: a map, a board, a wide table |

## Radius

Radius is part of each component. You should almost never write a radius class.

| Radius | Used by |
| --- | --- |
| 4px | badges, checkboxes, `kbd` |
| 6px | small controls, dropdown items |
| 8px | default and large controls, tooltips, toasts |
| 12px | cards, modals, dropdowns, popovers |

- Inside a rounded surface, a nested element has a smaller radius than the surface, never a larger one.
- An image at the top or bottom of a card uses `card-img-top` or `card-img-bottom`, which round only the outer corners.
- `rounded-circle` is for avatars. Neither `rounded-circle` nor `rounded-pill` is for buttons, badges or cards.
- To change the radius of the whole interface set `data-bs-theme-radius` on `<html>`; do not override components one by one.

## Making a view denser

Change one thing for the whole view, in this order, and stop as soon as it fits:

1. Use `table-sm` for the table.
2. Use small controls in the toolbar above it.
3. Use `card-sm` for repeated tiles.
4. Reduce the number of columns shown, not the padding of cells.

Do not shrink text with `small` or `fs-*` to gain room, and do not remove the gutter of `.row-cards`.
