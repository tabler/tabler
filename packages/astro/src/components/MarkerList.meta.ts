import type { ComponentMeta } from '../lib/component-meta'

export const markerListMeta = {
  component: 'MarkerList',
  whenNotToUse: [],
  aliases: ['list marker', 'check list', 'icon list'],
  replaces: ['.list-marker', '.list-marker-check', '.list-marker-x', '.list-marker-minus', '.list-marker-arrow-right'],
  example: '<MarkerList marker="x" color="red"><li>Item 1</li><li>Item 2</li></MarkerList>',
} satisfies ComponentMeta
