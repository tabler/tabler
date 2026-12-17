import type { ComponentMeta } from '../lib/component-meta'

export const cardActionsMeta = {
  component: 'CardActions',
  whenNotToUse: [],
  aliases: ['card toolbar'],
  replaces: ['.card-actions'],
  example: '<CardActions><Button text="View all" size="sm" href="./invoice.html" /></CardActions>',
  allowedClasses: ['btn-actions'],
} satisfies ComponentMeta
