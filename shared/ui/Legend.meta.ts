import type { ComponentMeta } from '../lib/component-meta'

export const legendMeta = {
  component: 'Legend',
  whenNotToUse: [],
  aliases: ['chart legend'],
  replaces: ['.legend'],
  example: '<Legend color="primary" text="This year" />',
} satisfies ComponentMeta
