import type { ComponentMeta } from '../lib/component-meta'

export const inlineListMeta = {
  component: 'InlineList',
  whenNotToUse: [],
  aliases: ['list inline', 'dotted list', 'meta row'],
  replaces: ['.list-inline', '.list-inline-dots'],
  example: '<InlineList dots><InlineListItem>Up</InlineListItem><InlineListItem>Checked every 3 minutes</InlineListItem></InlineList>',
} satisfies ComponentMeta
