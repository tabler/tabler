import type { ComponentMeta } from '../lib/component-meta'

export const stepsMeta = {
  component: 'Steps',
  whenNotToUse: [],
  aliases: ['stepper', 'wizard'],
  replaces: ['.steps', '.step-item'],
  example: "<Steps steps={['Cart', 'Billing', 'Confirmation']} active={2} numbers aria-label=\"Checkout progress\" />",
} satisfies ComponentMeta
