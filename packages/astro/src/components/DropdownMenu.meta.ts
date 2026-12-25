import type { ComponentMeta } from '../lib/component-meta'

export const dropdownMenuMeta = {
  component: 'DropdownMenu',
  whenNotToUse: [],
  aliases: ['menu', 'context menu'],
  replaces: ['.dropdown-menu', '.dropdown-menu-scrollable'],
  example: '<DropdownMenu align="end"><DropdownItem text="Edit" /><DropdownItem text="Duplicate" /></DropdownMenu>',
  allowedClasses: ['dropdown-menu-demo'],
} satisfies ComponentMeta
