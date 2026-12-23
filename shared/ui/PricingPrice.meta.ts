import type { ComponentMeta } from '../lib/component-meta'

export const pricingPriceMeta = {
  component: 'PricingPrice',
  whenNotToUse: [],
  aliases: ['price'],
  replaces: ['.pricing-price', '.pricing-price-currency', '.pricing-price-description'],
  example: "<PricingPrice price={599} period={['per team', 'per year']} class=\"m-0\" />",
} satisfies ComponentMeta
