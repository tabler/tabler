import type { ComponentMeta } from '../lib/component-meta'

// deprecated(2.0): draws the old `.steps` classes, `Stepper` replaces it
export const stepsMeta = {
  component: 'Steps',
  whenNotToUse: [
    {
      when: 'Any new page',
      why: 'The `steps` classes are deprecated and go away in 2.0.',
      instead: '`<Stepper horizontal class="w-100">`, or `<Stepper>` for a vertical list',
    },
  ],
  example: "<Steps steps={['Cart', 'Billing', 'Confirmation']} active={2} numbers aria-label=\"Checkout progress\" />",
} satisfies ComponentMeta
