import type { ComponentMeta } from '../../lib/component-meta'

export const inputIconMeta = {
  component: 'InputIcon',
  whenNotToUse: [],
  aliases: ['search field'],
  replaces: ['.input-icon'],
  example: '<InputIcon icon="mail" placeholder="Email address" prepend type="email" />',
} satisfies ComponentMeta
