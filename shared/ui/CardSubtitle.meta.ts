import type { ComponentMeta } from '../lib/component-meta'

export const cardSubtitleMeta = {
  component: 'CardSubtitle',
  whenNotToUse: [],
  aliases: ['card description'],
  replaces: ['.card-subtitle'],
  example: '<CardSubtitle>Invoices are issued on the 18th of each month.</CardSubtitle>',
} satisfies ComponentMeta
