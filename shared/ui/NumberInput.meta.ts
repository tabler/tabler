import type { ComponentMeta } from '../lib/component-meta'

export const numberInputMeta = {
  component: 'NumberInput',
  whenNotToUse: [],
  aliases: ['stepper', 'quantity'],
  example: '<NumberInput id="product-quantity" name="quantity" value={1} min={1} max={product.stock} />',
  allowedClasses: ['is-valid', 'is-invalid'],
} satisfies ComponentMeta
