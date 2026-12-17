import type { ComponentMeta } from '../lib/component-meta'

export const formTextMeta = {
  component: 'FormText',
  whenNotToUse: [],
  aliases: ['help text', 'hint'],
  replaces: ['.form-text'],
  example: '<FormText id="payment-form-number-hint">Enter your 16-digit number.</FormText>',
} satisfies ComponentMeta
