import type { ComponentMeta } from '../lib/component-meta'

export const iconListMeta = {
  component: 'IconList',
  whenNotToUse: [],
  aliases: ['feature list', 'checklist'],
  replaces: ['.list-icon'],
  example: '<IconList>{features.map((text) => <IconListItem>{text}</IconListItem>)}</IconList>',
} satisfies ComponentMeta
