import type { ComponentMeta } from '../lib/component-meta'

export const chipMeta = {
  component: 'Chip',
  whenNotToUse: [
    {
      when: 'A read-only label, such as a status or a count',
      why: 'A chip looks like something the user can select, open or remove.',
      instead: '`Badge`',
    },
    {
      when: '`dismissible` with `href` or `as="button"`',
      why: 'A button cannot sit inside a link or another button, so the dismiss button is not rendered.',
      instead: 'a static chip with `dismissible`',
    },
  ],
  aliases: ['tag', 'pill', 'filter', 'token'],
  replaces: ['.chip'],
  example: '<Chip text="Status: Paid" dismissible />',
  allowedClasses: ['cursor-move'],
} satisfies ComponentMeta
