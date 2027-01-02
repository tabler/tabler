import type { ComponentMeta } from '../lib/component-meta'

export const creditCardFlipMeta = {
  component: 'CreditCardFlip',
  whenNotToUse: [
    {
      when: 'the card has links or buttons on it',
      why: 'the flip button covers the whole card, so they cannot be clicked',
      instead: '<CreditCard />',
    },
  ],
  aliases: ['flip card', 'card with a back side'],
  replaces: ['.credit-card-flip'],
  example: '<CreditCardFlip><CreditCard network="visa" label="Card number" lastDigits="4242" /><CreditCardBack text="Lost your card? Block it in the app." /></CreditCardFlip>',
} satisfies ComponentMeta
