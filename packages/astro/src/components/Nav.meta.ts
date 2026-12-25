import type { ComponentMeta } from '../lib/component-meta'

export const navMeta = {
  component: 'Nav',
  whenNotToUse: [],
  aliases: ['tabs', 'pills', 'side menu'],
  replaces: ['.nav'],
  example: '<Nav variant="tabs" card aria-label="Order status"><NavItem text="All" active /><NavItem text="Paid" /></Nav>',
} satisfies ComponentMeta
