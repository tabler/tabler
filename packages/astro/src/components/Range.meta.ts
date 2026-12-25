import type { ComponentMeta } from '../lib/component-meta'

export const rangeMeta = {
  component: 'Range',
  whenNotToUse: [],
  aliases: ['slider'],
  replaces: ['.range-slider'],
  example: '<Range value={[20, 80]} id="tooltip" ariaLabel="Budget range" tooltip ticks={20} />',
} satisfies ComponentMeta
