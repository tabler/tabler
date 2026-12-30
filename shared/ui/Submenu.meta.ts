import type { ComponentMeta } from '../lib/component-meta'

export const submenuMeta = {
  component: 'Submenu',
  whenNotToUse: [],
  aliases: ['submenu', 'nested menu', 'flyout menu'],
  replaces: ['.submenu'],
  example: '<Submenu icon="folder" text="Move to"><MenuItem text="Inbox" /><MenuItem text="Archive" /></Submenu>',
} satisfies ComponentMeta
