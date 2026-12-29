import type { ComponentMeta } from '../lib/component-meta'

export const legendDotMeta = {
  component: 'LegendDot',
  whenNotToUse: [
    {
      when: 'A marker with its label next to it',
      why: 'Legend draws the dot and the label together, with the right gap.',
      instead: '<Legend color="blue" text="Revenue" />',
    },
  ],
  aliases: ['color dot', 'swatch'],
  replaces: ['.legend-dot'],
  example: '<LegendDot color="green" />',
} satisfies ComponentMeta
