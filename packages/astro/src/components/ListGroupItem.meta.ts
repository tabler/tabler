import type { ComponentMeta } from '../lib/component-meta'

export const listGroupItemMeta = {
  component: 'ListGroupItem',
  whenNotToUse: [],
  aliases: ['list item', 'row'],
  replaces: ['.list-group-item', '.list-group-item-title', '.list-group-item-description'],
  example: '<ListGroupItem title={item.title} description={item.description} />',
  allowedClasses: ['sortable-fixed', 'px-0'],
} satisfies ComponentMeta
