import type { ComponentMeta } from '../lib/component-meta'

export const navItemMeta = {
  component: 'NavItem',
  whenNotToUse: [],
  aliases: ['tab'],
  example: '<Nav variant="tabs" tabs><NavItem tab="pane-details" text="Details" active /><NavItem tab="pane-activity" text="Activity" /></Nav>',
} satisfies ComponentMeta
