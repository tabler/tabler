import type { ComponentMeta } from '../lib/component-meta'

export const ratingMeta = {
  component: 'Rating',
  whenNotToUse: [],
  aliases: ['stars', 'review'],
  example: '<Rating id="icon-star" value={4} />',
} satisfies ComponentMeta
