import type { ComponentMeta } from '../lib/component-meta'

export const legendListMeta = {
  component: 'LegendList',
  whenNotToUse: [],
  aliases: ['chart legend'],
  replaces: ['.legend-list'],
  example: '<LegendList><Legend color="primary" text="This year" /><Legend color="secondary" text="Last year" /></LegendList>',
} satisfies ComponentMeta
