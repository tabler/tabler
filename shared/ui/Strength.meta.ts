import type { ComponentMeta } from '../lib/component-meta'

export const strengthMeta = {
  component: 'Strength',
  whenNotToUse: [],
  aliases: ['password strength'],
  replaces: ['.strength'],
  example: '<Strength segments={3} showText={false} ariaLabel="Password strength, three segments" />',
} satisfies ComponentMeta
