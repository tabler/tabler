import type { ComponentMeta } from '../lib/component-meta'

export const signalMeta = {
  component: 'Signal',
  whenNotToUse: [],
  aliases: ['priority', 'strength bars'],
  replaces: ['.signal'],
  example: '<Signal value={2} color={color} ariaLabel={`2 of 3, ${color}`} />',
} satisfies ComponentMeta
