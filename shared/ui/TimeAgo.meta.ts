import type { ComponentMeta } from '../lib/component-meta'

export const timeAgoMeta = {
  component: 'TimeAgo',
  whenNotToUse: [],
  aliases: ['relative time'],
  example: '<TimeAgo date={at(-4 * HOUR)} title="Edited after review" />',
} satisfies ComponentMeta
