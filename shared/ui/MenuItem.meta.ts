import type { ComponentMeta } from '../lib/component-meta'

export const menuItemMeta = {
  component: 'MenuItem',
  whenNotToUse: [
    {
      when: '`href="#"` on an action, such as "Delete"',
      why: 'The link goes nowhere, and an action is a button.',
      instead: '<MenuItem text="Delete" color="danger" />, without `href`',
    },
    {
      when: 'A destructive item without a line above it',
      why: 'It is easy to click by mistake.',
      instead: 'Put it last, after <div class="menu-divider"></div>',
    },
  ],
  aliases: ['menu item'],
  replaces: ['.menu-item', '.menu-item-indicator'],
  example: '<MenuItem icon="trash" text="Delete" color="danger" />',
  allowedClasses: ['form-switch', 'menu-toggle'],
} satisfies ComponentMeta
