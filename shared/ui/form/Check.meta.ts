import type { ComponentMeta } from '../../lib/component-meta'

export const checkMeta = {
  component: 'Check',
  whenNotToUse: [],
  aliases: ['checkbox', 'radio', 'switch', 'toggle'],
  example: '<Check title="Free" type="radio" name="membership" checked />',
} satisfies ComponentMeta
