import type { ComponentMeta } from '../lib/component-meta'

export const dropdownSubmenuMeta = {
  component: 'DropdownSubmenu',
  whenNotToUse: [],
  aliases: ['submenu', 'nested menu', 'flyout menu'],
  replaces: ['.submenu'],
  example: '<DropdownSubmenu icon="folder" text="Move to"><DropdownItem text="Inbox" /><DropdownItem text="Archive" /></DropdownSubmenu>',
} satisfies ComponentMeta
