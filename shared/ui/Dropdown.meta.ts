import type { ComponentMeta } from '../lib/component-meta'

export const dropdownMeta = {
  component: 'Dropdown',
  whenNotToUse: [],
  aliases: ['dropend', 'dropstart', 'submenu'],
  replaces: ['.dropstart', '.dropend'],
  example: '<Dropdown direction="end"><DropdownItem text="Share" class="dropdown-toggle" data-bs-toggle="dropdown" /><DropdownMenu>…</DropdownMenu></Dropdown>',
} satisfies ComponentMeta
