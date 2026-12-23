import type { ComponentMeta } from '../lib/component-meta'

export const emptyMeta = {
  component: 'Empty',
  whenNotToUse: [],
  aliases: ['empty state', 'no results'],
  replaces: ['.empty'],
  example: '<Empty icon="inbox-off" title="No messages" description="New messages from your team show up here." />',
} satisfies ComponentMeta
