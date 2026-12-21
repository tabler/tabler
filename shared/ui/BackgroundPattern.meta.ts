import type { ComponentMeta } from '../lib/component-meta'

export const backgroundPatternMeta = {
  component: 'BackgroundPattern',
  whenNotToUse: [],
  aliases: ['pattern'],
  example: '<BackgroundPattern pattern={pattern} class="border rounded mb-3" style="height: 8rem;" />',
  allowedClasses: ['border', 'rounded', 'bg-pattern-opacity-*'],
  allowedStyles: ['height'],
} satisfies ComponentMeta
