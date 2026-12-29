import type { ComponentMeta } from '../lib/component-meta'

export const closeButtonMeta = {
  component: 'CloseButton',
  whenNotToUse: [],
  aliases: ['close', 'dismiss', 'remove'],
  replaces: ['.btn-close'],
  example: '<CloseButton label="Close" dismiss="offcanvas" />',
} satisfies ComponentMeta
