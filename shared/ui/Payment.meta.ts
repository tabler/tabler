import type { ComponentMeta } from '../lib/component-meta'

export const paymentMeta = {
  component: 'Payment',
  whenNotToUse: [
    {
      when: 'No `ariaLabel` when the name of the provider is not next to the logo',
      why: 'The logo is a background image, so a screen reader says nothing.',
      instead: '`ariaLabel={paymentProviderName(provider)}`',
    },
  ],
  aliases: ['card logo', 'payment method'],
  replaces: ['.payment'],
  example: '<Payment payment={provider} size="sm" ariaLabel={paymentProviderName(provider)} />',
} satisfies ComponentMeta
