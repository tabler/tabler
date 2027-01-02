import type { ComponentMeta } from '../lib/component-meta'

export const progressStepsMeta = {
  component: 'ProgressSteps',
  whenNotToUse: [],
  aliases: ['wizard progress'],
  replaces: ['.progress-steps'],
  example: "<ProgressSteps labels={['Account', 'Profile', 'Billing', 'Review']} active={3} ariaLabel=\"Checkout progress\" />",
} satisfies ComponentMeta
