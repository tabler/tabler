import type { ComponentMeta } from '../lib/component-meta'

export const sparklineMeta = {
  component: 'Sparkline',
  whenNotToUse: [],
  aliases: ['inline chart'],
  replaces: ['.sparkline'],
  example: '<Sparkline values="1,2,3,2,4,3,5" type="bar" color="warning" ariaLabel="Daily activity" />',
} satisfies ComponentMeta
