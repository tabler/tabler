import type { ComponentMeta } from '../lib/component-meta'

export const creditCardBackMeta = {
  component: 'CreditCardBack',
  whenNotToUse: [
    {
      when: 'you show the front of a card',
      why: 'the back has no chip, network or card number',
      instead: '<CreditCard />',
    },
  ],
  aliases: ['back of a card', 'security code side'],
  replaces: ['.credit-card-back'],
  example: '<CreditCardBack color="primary" text="Lost your card? Block it in the app." />',
} satisfies ComponentMeta
