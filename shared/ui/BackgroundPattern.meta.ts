import type { ComponentMeta } from '../lib/component-meta'

export const backgroundPatternMeta = {
  component: 'BackgroundPattern',
  whenNotToUse: [],
  aliases: ['pattern'],
  example: '<BackgroundPattern pattern={pattern} class="border rounded mb-3 ratio ratio-21x9" />',
  allowedClasses: ['border', 'rounded', 'bg-pattern-opacity-*', 'ratio', 'ratio-*'],
  allowedStyles: ['height'],
} satisfies ComponentMeta
