import type { ComponentMeta } from '../lib/component-meta'

export const switchIconMeta = {
  component: 'SwitchIcon',
  whenNotToUse: [],
  aliases: ['like', 'favorite', 'toggle'],
  replaces: ['.switch-icon'],
  example: '<SwitchIcon icon="heart" activeColor="red" variant="scale" data-request="ok" ariaLabel="Like" />',
} satisfies ComponentMeta
