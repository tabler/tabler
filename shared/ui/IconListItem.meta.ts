import type { ComponentMeta } from '../lib/component-meta'

export const iconListItemMeta = {
  component: 'IconListItem',
  whenNotToUse: [],
  aliases: ['feature'],
  example: '<IconListItem icon="users"><span><strong>{users}</strong> Users</span></IconListItem>',
} satisfies ComponentMeta
