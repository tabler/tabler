import type { ComponentMeta } from '../lib/component-meta'

export const chartRadialMeta = {
  component: 'ChartRadial',
  whenNotToUse: [],
  aliases: ['gauge', 'radial chart'],
  example: '<ChartRadial id="task-progress" title="Task progress" value={72} />',
} satisfies ComponentMeta
