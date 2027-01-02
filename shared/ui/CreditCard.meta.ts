import type { ComponentMeta } from '../lib/component-meta'

export const creditCardMeta = {
  component: 'CreditCard',
  whenNotToUse: [
    {
      when: 'you need a small logo of a payment method in a list or a footer',
      why: 'the component draws a whole card',
      instead: '<Payment payment="visa" />',
    },
  ],
  aliases: ['payment card', 'bank card', 'debit card', 'virtual card'],
  replaces: ['.credit-card'],
  example: '<CreditCard network="visa" label="Card number" lastDigits="4242" expiry="12/29" pattern="rings" showChip showContactless />',
} satisfies ComponentMeta
