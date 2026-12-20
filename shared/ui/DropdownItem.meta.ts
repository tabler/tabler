import type { ComponentMeta } from '../lib/component-meta'

export const dropdownItemMeta = {
  component: 'DropdownItem',
  whenNotToUse: [
    {
      when: '`href="#"` on an action, such as "Delete"',
      why: 'The link goes nowhere, and an action is a button.',
      instead: '<DropdownItem text="Delete" color="danger" />, without `href`',
    },
    {
      when: 'A destructive item without a line above it',
      why: 'It is easy to click by mistake.',
      instead: 'Put it last, after <div class="dropdown-divider"></div>',
    },
  ],
  aliases: ['menu item'],
  replaces: ['.dropdown-item', '.dropdown-item-indicator'],
  example: '<DropdownItem icon="trash" text="Delete" color="danger" />',
  allowedClasses: ['form-switch', 'dropdown-toggle'],
} satisfies ComponentMeta
