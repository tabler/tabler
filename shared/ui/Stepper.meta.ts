import type { ComponentMeta } from '../lib/component-meta'

export const stepperMeta = {
  component: 'Stepper',
  whenNotToUse: [],
  aliases: ['wizard', 'numbered steps'],
  replaces: ['.stepper', '.stepper-item', '.steps', '.step-item'],
  example: "<Stepper steps={['Cart', 'Shipping', 'Payment']} active={2} horizontal color=\"green\" class=\"w-100\" />",
} satisfies ComponentMeta
