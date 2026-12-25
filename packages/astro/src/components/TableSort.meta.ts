import type { ComponentMeta } from '../lib/component-meta'

export const tableSortMeta = {
  component: 'TableSort',
  whenNotToUse: [],
  aliases: ['sortable header', 'sort button'],
  replaces: ['.table-sort'],
  example: '<th><TableSort text="Name" sort="sort-name" /></th>',
} satisfies ComponentMeta
