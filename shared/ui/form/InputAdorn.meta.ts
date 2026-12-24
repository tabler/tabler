import type { ComponentMeta } from '../../lib/component-meta'

export const inputAdornMeta = {
  component: 'InputAdorn',
  whenNotToUse: [],
  aliases: ['input with a prefix', 'input with a unit'],
  replaces: ['.form-adorn'],
  example: '<InputAdorn prefix="$" suffix="USD" placeholder="0.00" aria-label="Price in dollars" />',
} satisfies ComponentMeta
