# Spacing

## The scale

| Step | Value | Typical use |
| --- | --- | --- |
| `1` | 4px | text that belongs to the line above: a hint, a caption, a page subtitle |
| `2` | 8px | items of one group: buttons, badges, a control and its button, a label and its control |
| `3` | 16px | the default: blocks in a card, fields in a form, cards in the grid |
| `4` | 24px | a new section: inside a card, or between the page header and the body |
| `5` | 32px | the end of a form before its actions; a divider (`hr`) |
| `6` | 40px | almost never in an app page |

The step number goes into every spacing class: `mb-3`, `g-2`, `gap-2`, `space-y-4`, `p-3`. The exact values are in [tokens.md](tokens.md).

## Three bands

Think of every distance as belonging to one of three bands. A distance from a higher band never appears inside a lower one.

- **Inside a component: 4px and 8px.** Between an icon and its label, a label and its control, two buttons, two badges. Almost always built into the component or its list wrapper.
- **Inside a card: 16px, and 24px for a new section.** Between paragraphs, fields, a chart and its legend.
- **Between regions: 16px between cards, 24px around the page body.** Set by `.row-cards` and by the page classes.

## The parent sets the spacing

A margin on a child breaks as soon as the child is last, wraps to a new line or is hidden. A gap on the parent does not.

Incorrect:

```html
<button type="button" class="btn me-2">Cancel</button>
<button type="submit" class="btn btn-primary">Save</button>
```

Correct:

```html
<div class="btn-list">
  <button type="button" class="btn">Cancel</button>
  <button type="submit" class="btn btn-primary">Save</button>
</div>
```

| Children | Parent class | Gap |
| --- | --- | --- |
| Buttons | `.btn-list` | 8px |
| Badges | `.badge-list` | 8px |
| Tags | `.tag-list` | 8px |
| Avatars | `.avatar-list`, plus `.avatar-list-stacked` to overlap them | 8px |
| Cards | `.row.row-cards` | 16px |
| Columns of fields | `.row.g-3` | 16px |
| A field and its button | `.row.g-2` | 8px |
| Blocks stacked in a column | `.space-y` (16px), `.space-y-2`, `.space-y-4` | by step |
| Rows separated by a line | `.divide-y`, plus `.py-3` on each row | 16px above and below the line |

Use `.btn-list.justify-content-end` to push a group of actions to the right, not `ms-auto` on the first button.

## Between cards

`.row-cards` sets both the horizontal and the vertical gutter to 16px. Add `.row-deck` whenever cards stand side by side as equals, so they share one height.

Incorrect:

```html
<div class="row">
  <div class="md:col-6"><div class="card mb-4">…</div></div>
  <div class="md:col-6"><div class="card mb-4">…</div></div>
</div>
```

Correct:

```html
<div class="row row-deck row-cards">
  <div class="md:col-6"><div class="card">…</div></div>
  <div class="md:col-6"><div class="card">…</div></div>
</div>
```

To stack several cards inside one column of the grid, nest a second `.row.row-cards` with `.col-12` children. The nested row keeps the same 16px.

```html
<div class="row row-cards">
  <div class="lg:col-8"><div class="card">…</div></div>
  <div class="lg:col-4">
    <div class="row row-cards">
      <div class="col-12"><div class="card">…</div></div>
      <div class="col-12"><div class="card">…</div></div>
    </div>
  </div>
</div>
```

A heading between two groups of cards is an `h2.subheader.mb-0` placed in its own `.col-12`, with `mt-3` on every heading but the first. See [patterns.md](patterns.md).

## Inside a card body

- Blocks are 16px apart: `mb-3` on each block, or `.space-y` on the body when every child is a block.
- The last child loses its bottom margin automatically. Do not add `mb-0` to it.
- `.card-title` already has 16px below it. Do not add a margin to the title or to the element after it.
- A second section in the same card starts with a `.card-title.mt-4`.
- An avatar and the text beside it are 8px apart up to `avatar-sm` and 16px apart from the default avatar up. A row of a `.list-group` gets its 16px from the item slots. Outside a list group, a default avatar with text is a plain `row align-items-center`: the default gutter is the 16px.
- An icon in front of text outside a button, menu item or nav link gets `me-2`, the same 8px a button has built in. Not `me-1`.
- A table, list group or chart that fills the card goes outside `.card-body`, directly in `.card`, so it reaches the card edges: `.table.card-table` in `.table-responsive`, `.list-group.list-group-flush`.

Incorrect:

```html
<div class="card-body p-4">
  <h2 class="card-title mb-4">Profile</h2>
  <div class="card">…</div>
</div>
```

Correct:

```html
<div class="card-body">
  <h2 class="card-title">Profile</h2>
  <p class="text-secondary">…</p>
  <h2 class="card-title mt-4">Password</h2>
  <p class="text-secondary">…</p>
</div>
```

## Forms

- One field is a wrapper with `.form-label`, the control and an optional `.form-text`. The label and the hint carry their own margins.
- Stacked fields: `mb-3` on each wrapper.
- Fields side by side: `.row.g-3`, one field per column. The row replaces the `mb-3` of the fields in it; put `mb-3` on the row when more fields follow. A plain `.row` with `mb-3` on every field leaves 16px too much under the last row.
- A control with a button that sends it ("Send invite", "Search") on the same line: `.row.g-2` with `.col` and `.col-auto`. A button that acts on the value of the field (copy, show the password) is attached with `.input-group`.
- The submit row of a form in a card is a `.card-footer` with a `.btn-list.justify-content-end`, the primary button last. Add Cancel before it when there is a place to go back to (create, edit from a list); a settings page has Save alone. `.form-footer` with the button at the start is only for a form without a card, such as sign in.
- The label is above its control. Do not build horizontal forms with `col-form-label`; when a form is too long, use two columns in a `.row.g-3`.
- A required field has `class="form-label required"` on the label and `required` on the control. When every field is required (sign in, a dialog with two or three fields), mark none.
- A hint is a `.form-text` under the control. `.form-label-description` is only for short metadata of the label: a counter, a "Forgot password" link. A `.form-help` popover is only for extra detail, see [patterns.md](patterns.md).
- No placeholder by default. Use one only as an example of a format that is not obvious (`https://example.com`), and in a field without a visible label, such as a search, which then has an `aria-label`. A placeholder never repeats the label and never carries an instruction.
- A short value (postal code, year, CVC) shares a `.row.g-3` with a related field: `col-4` and `col-8`. Without a related field it stays full width. Do not leave a narrow field alone in its line.
- A decorative icon goes inside the field with `.input-icon`. `.input-group-flat` is for a prefix or a unit, a plain `.input-group` for an attached button.
- A validation message is an `.invalid-feedback` right after the control. The `.form-text` stays, after the message.
- Checkboxes and radios in a group keep their built-in distance. Do not wrap each in `mb-3`.
- A group of checkboxes or radios is stacked. Use `form-check-inline` only for two or three one-word options (Yes / No). Which control fits a choice is in [patterns.md](patterns.md).
- A label keeps its 8px to the control below it. Do not put `mb-0` or `mb-1` on a `.form-label` above a control. A label beside its control, on the same line, is the one case for `mb-0`.
- A group of controls (radios, checkboxes, a select group, image checks) is one field: a `<fieldset class="mb-3">` with the group label as `<legend class="form-label">`. The legend needs nothing else: no `float-none`, no `mb-0`, no inline `font-size`. It then has the same size and the same 8px as every other label of the form.

```html
<form>
  <div class="row g-3 mb-3">
    <div class="md:col">
      <label class="form-label" for="first-name">First name</label>
      <input type="text" class="form-control" id="first-name" />
    </div>
    <div class="md:col">
      <label class="form-label" for="last-name">Last name</label>
      <input type="text" class="form-control" id="last-name" />
    </div>
  </div>
  <div class="mb-3">
    <label class="form-label" for="email">Email</label>
    <input type="email" class="form-control" id="email" />
    <div class="form-text">We only use it to sign you in.</div>
  </div>
  <fieldset class="mb-3">
    <legend class="form-label">Report type</legend>
    <div class="form-selectgroup">
      <label class="form-selectgroup-item">
        <input type="radio" name="type" value="simple" class="form-selectgroup-input" checked />
        <span class="form-selectgroup-label">Simple</span>
      </label>
      <label class="form-selectgroup-item">
        <input type="radio" name="type" value="advanced" class="form-selectgroup-input" />
        <span class="form-selectgroup-label">Advanced</span>
      </label>
    </div>
  </fieldset>
  <div class="form-footer">
    <button type="submit" class="btn btn-primary">Save</button>
  </div>
</form>
```

## Headers with actions

A title on the left and actions on the right is always the same row: `.row.g-2.align-items-center`, the title in `.col`, the actions in `.col-auto.ms-auto` wrapped in `.btn-list`. In a `.card-header` the header is already a flex row, so put `ms-auto` on the action or use `.card-actions`.

## When a layout looks wrong

- **Cramped:** two groups are separated by the same step as the items inside them. Raise the distance between the groups by one step; do not raise everything.
- **Loose:** a step from the "between regions" band is used inside a card. Go down to `3`.
- **Uneven:** some siblings have a margin and some do not. Remove the margins and set a gap on the parent.
- **Double padding:** a padded element sits inside another padded element. Remove the inner padding or take the element out of `.card-body`.
