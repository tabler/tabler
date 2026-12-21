import type { ComponentMeta } from '../lib/component-meta'

export const cardToggleMeta = {
  component: 'CardToggle',
  whenNotToUse: [],
  aliases: ['show more', 'expand card'],
  replaces: ['.card-toggle'],
  example: '<CardToggle target="card-toggle-usage" label="Toggle details" />',
} satisfies ComponentMeta
