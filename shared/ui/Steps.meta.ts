import type { ComponentMeta } from '../lib/component-meta'

export const stepsMeta = {
  component: 'Steps',
  whenNotToUse: [],
  aliases: ['stepper', 'wizard'],
  example: '<Steps count={3} active={2} numbers color="green" class="my-4" />',
} satisfies ComponentMeta
