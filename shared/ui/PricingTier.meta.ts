import type { ComponentMeta } from '../lib/component-meta'

export const pricingTierMeta = {
  component: 'PricingTier',
  whenNotToUse: [],
  aliases: ['pricing card', 'plan'],
  replaces: ['.pricing-card', '.pricing-title', '.pricing-label', '.pricing-features', '.pricing-btn'],
  example: '<PricingTier title="Premium" price={49} period={[\'per user\', \'per month\']} features={[\'Up to 10 users\']} label="Popular" featured><Button slot="button" href="#" text="Get started" color="primary" block /></PricingTier>',
} satisfies ComponentMeta
