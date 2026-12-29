import type { ComponentMeta } from '../lib/component-meta'

export const cardBackdropMeta = {
  component: 'CardBackdrop',
  whenNotToUse: [],
  replaces: ['.card-backdrop', '.card-backdrop-start'],
  example: '<CardBackdrop pattern="dots" />',
} satisfies ComponentMeta
