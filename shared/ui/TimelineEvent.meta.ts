import type { ComponentMeta } from '../lib/component-meta'

export const timelineEventMeta = {
  component: 'TimelineEvent',
  whenNotToUse: [],
  aliases: ['timeline item'],
  replaces: ['.timeline-event', '.timeline-event-icon', '.timeline-event-card'],
  example: '<TimelineEvent icon="truck" title="Shipped" time="Jun 3" pending><p class="fg-secondary mb-0">Waiting for the courier.</p></TimelineEvent>',
} satisfies ComponentMeta
