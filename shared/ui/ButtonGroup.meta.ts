import type { ComponentMeta } from '../lib/component-meta'

export const buttonGroupMeta = {
  component: 'ButtonGroup',
  whenNotToUse: [],
  aliases: ['toolbar'],
  replaces: ['.btn-group'],
  example: '<ButtonGroup><Button icon="archive" iconOnly text="Archive" /><Button icon="trash" iconOnly text="Delete" /></ButtonGroup>',
} satisfies ComponentMeta
