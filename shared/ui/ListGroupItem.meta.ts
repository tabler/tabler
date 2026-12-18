import type { ComponentMeta } from '../lib/component-meta'

export const listGroupItemMeta = {
  component: 'ListGroupItem',
  whenNotToUse: [],
  aliases: ['list item', 'row'],
  replaces: ['.list-group-item'],
  example: '<ListGroupItem title={item.title} description={item.description} />',
  allowedClasses: ['sortable-fixed', 'px-0'],
} satisfies ComponentMeta
