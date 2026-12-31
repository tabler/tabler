import type { ComponentMeta } from '../lib/component-meta'

export const trendingMeta = {
  component: 'Trending',
  whenNotToUse: [
    {
      when: 'A change of a number written by hand with `fg-green` or `fg-red`',
      why: 'The component picks the color and the arrow from the sign, and says "Increased by" to a screen reader.',
      instead: '`<Trending value={...} />`',
    },
  ],
  aliases: ['delta', 'change'],
  example: '<Trending value={stat.change} inverted={stat.inverted} />',
} satisfies ComponentMeta
