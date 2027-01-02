import type { ComponentMeta } from '../lib/component-meta'

export const cardTitleMeta = {
  component: 'CardTitle',
  whenNotToUse: [
    {
      when: '`class="mb-0"` inside `CardHeader`',
      why: 'The card header already removes the margin of the title.',
      instead: 'No class',
    },
    {
      when: 'The title of a dialog',
      why: 'A dialog title has its own size and spacing, and the dialog is labelled by it.',
      instead: '<DialogHeader title="…" titleId="…" />, or <DialogTitle id="…"> when the dialog has no header',
    },
  ],
  aliases: ['card heading'],
  replaces: ['.card-title'],
  example: '<CardTitle>Invoices</CardTitle>',
  allowedClasses: ['text-center', 'text-end', 'text-truncate'],
} satisfies ComponentMeta
