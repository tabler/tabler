import type { ComponentMeta } from '../lib/component-meta'

export const inlineListItemMeta = {
  component: 'InlineListItem',
  whenNotToUse: [],
  aliases: ['list inline item'],
  replaces: ['.list-inline-item'],
  example: '<InlineListItem><a href="#" class="link-secondary">Documentation</a></InlineListItem>',
} satisfies ComponentMeta
