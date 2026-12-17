import type { ComponentMeta } from '../lib/component-meta'

export const textShimmerMeta = {
  component: 'TextShimmer',
  whenNotToUse: [],
  aliases: ['loading text', 'thinking'],
  replaces: ['.text-shimmer'],
  example: '<TextShimmer class="text-secondary" live>Reading the file…</TextShimmer>',
} satisfies ComponentMeta
