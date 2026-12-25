import type { ComponentMeta } from '../lib/component-meta'

export const badgeMeta = {
  component: 'Badge',
  whenNotToUse: [
    {
      when: 'A palette color, such as `green` or `red`, for a status',
      why: 'A palette name does not say what the status means. Palette colors are for categories.',
      instead: '`color="success"`, `"warning"`, `"danger"` or `"info"`',
    },
    {
      when: 'A status without `light`',
      why: 'A solid badge is as strong as a primary button, and a table full of them hides the content.',
      instead: '`light`',
    },
  ],
  limits: { maxLabelChars: 16 },
  aliases: ['label', 'pill', 'status'],
  replaces: ['.badge'],
  example: '<Badge text="Active" color="success" light class="ms-1" />',
  allowedClasses: ['text-uppercase'],
} satisfies ComponentMeta
