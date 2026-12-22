import type { ComponentMeta } from '../lib/component-meta'

export const subheaderMeta = {
  component: 'Subheader',
  whenNotToUse: [],
  aliases: ['overline', 'eyebrow'],
  replaces: ['.subheader'],
  example: '<Subheader as="h2" class="mb-1">{title}</Subheader>',
} satisfies ComponentMeta
