import type { ComponentMeta } from '../lib/component-meta'

export const chartSparklineMeta = {
  component: 'ChartSparkline',
  whenNotToUse: [],
  aliases: ['small chart'],
  example: '<ChartSparkline id="docs-sparkline-line" type="line" color="green" data="4,9,6,10,7,12,8" />',
} satisfies ComponentMeta
