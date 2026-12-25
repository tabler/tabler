import type { ComponentMeta } from '../lib/component-meta'

export const ribbonMeta = {
  component: 'Ribbon',
  whenNotToUse: [],
  aliases: ['corner badge', 'bookmark'],
  replaces: ['.ribbon'],
  example: '<Ribbon text="Featured" color="pink" />',
} satisfies ComponentMeta
