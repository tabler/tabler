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
  ],
  aliases: ['checkbox', 'radio', 'switch', 'toggle'],
  replaces: ['.form-check-input', '.check', '.radio', '.switch'],
  example: '<Check title="Free" type="radio" name="membership" checked />',
  allowedClasses: ['table-selectable-check', 'list-group-selectable-check'],
} satisfies ComponentMeta
