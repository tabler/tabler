import type { ComponentMeta } from '../lib/component-meta'

export const tableMeta = {
  component: 'Table',
  whenNotToUse: [
    {
      when: 'A table without a name',
      why: 'The table scrolls with the keyboard, so focus stops on it, and a screen reader has nothing to call it.',
      instead: '`label="Orders"`, or `labelledby` with the id of the heading above it',
    },
  ],
  aliases: ['data table', 'grid'],
  replaces: ['.table', '.table-responsive'],
  example: '<Table label="Orders" card><thead><tr><th>Order</th><th class="text-end">Total</th></tr></thead><tbody>…</tbody></Table>',
  allowedClasses: ['text-tabular'],
} satisfies ComponentMeta
