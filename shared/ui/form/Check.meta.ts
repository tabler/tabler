import type { ComponentMeta } from '../../lib/component-meta'

export const checkMeta = {
  component: 'Check',
  whenNotToUse: [
    {
      when: '`switch` in a form with a Save button',
      why: 'A switch works at once, like a light switch, so people do not expect to save it.',
      instead: '`<Check title="…" />` without `switch`',
    },
    {
      when: 'No `title` and no `ariaLabel` outside a `<label>`',
      why: 'The field has no name, so a screen reader only says "checkbox".',
      instead: '`ariaLabel="Select all orders"`',
    },
    {
      when: 'Several checks under each other in a plain `<div>` or `<fieldset>`',
      why: 'A `.form-field` has no margin of its own, so the checks touch. The gap between them comes from `.form-group`.',
      instead: '`<FormGroup as="fieldset" group label="…">` or `<div class="form-group">` around the checks',
    },
    {
      when: '`legacy` on a new page',
      why: 'It renders the `.form-check` markup of 1.x, which stays only for examples that show those names. `inline`, `showRequired` and `titleOn` with `titleOff` render it too, because they have no 2.0 class yet.',
      instead: '`<Check title="…" />`',
    },
  ],
  aliases: ['checkbox', 'radio', 'switch', 'toggle'],
  replaces: ['.form-check-input', '.check', '.radio', '.switch'],
  example: '<Check title="Free" type="radio" name="membership" checked />',
  allowedClasses: ['table-selectable-check', 'list-group-selectable-check'],
} satisfies ComponentMeta
