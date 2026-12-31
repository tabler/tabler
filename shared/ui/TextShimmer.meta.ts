import type { ComponentMeta } from '../lib/component-meta'

export const textShimmerMeta = {
  component: 'TextShimmer',
  whenNotToUse: [],
  aliases: ['loading text', 'thinking'],
  replaces: ['.text-shimmer'],
  example: '<TextShimmer class="fg-secondary" live>Reading the file…</TextShimmer>',
  allowedClasses: ['text-*', 'fg-*', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'small'],
} satisfies ComponentMeta
