import type { ComponentMeta } from '../lib/component-meta'

export const navLinkMeta = {
  component: 'NavLink',
  whenNotToUse: [],
  example: '<Nav variant="pills" vertical><NavLink href="#" text="Inbox" active /><NavLink href="#" text="Starred" /></Nav>',
  allowedClasses: ['p-3', 'text-start'],
} satisfies ComponentMeta
