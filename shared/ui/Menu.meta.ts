import type { ComponentMeta } from '../lib/component-meta'

export const menuMeta = {
  component: 'Menu',
  whenNotToUse: [],
  aliases: ['menu', 'context menu'],
  replaces: ['.menu', '.menu-scrollable'],
  example: '<Menu><MenuItem text="Edit" /><MenuItem text="Duplicate" /></Menu>',
  allowedClasses: ['menu-demo'],
} satisfies ComponentMeta
