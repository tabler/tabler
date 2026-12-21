import type { ComponentMeta } from '../lib/component-meta'

export const flagMeta = {
  component: 'Flag',
  whenNotToUse: [],
  aliases: ['country'],
  example: '<Flag size="xs" flag={(person.country_code ?? \'\') as FlagCountry} />',
} satisfies ComponentMeta
