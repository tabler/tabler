import type { ComponentMeta } from '../lib/component-meta'

export const pricingMeta = {
  component: 'Pricing',
  whenNotToUse: [],
  aliases: ['pricing table', 'plans'],
  replaces: ['.pricing'],
  example: '<Pricing><PricingTier title="Free" price={0} period={[\'per user\', \'per month\']} features={[\'Up to 3 users\']}><Button slot="button" href="#" text="Get started" block /></PricingTier></Pricing>',
} satisfies ComponentMeta
