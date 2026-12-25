import type { ComponentMeta } from '../lib/component-meta'

export const timelineMeta = {
  component: 'Timeline',
  whenNotToUse: [],
  aliases: ['activity feed', 'history'],
  replaces: ['.timeline'],
  example: '<Timeline><TimelineEvent icon="truck" title="Shipped" time="Jun 3">Picked up by the courier.</TimelineEvent></Timeline>',
} satisfies ComponentMeta
