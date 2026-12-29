import type { ComponentMeta } from '../lib/component-meta'

export const mentionMeta = {
  component: 'Mention',
  whenNotToUse: [],
  aliases: ['tag', 'chip in text', 'at mention'],
  replaces: ['.mention', '.mention-avatar', '.mention-app', '.mention-color', '.mention-count'],
  example: '<Mention text="JohnDoe" href="#" avatar="./static/avatars/035f.jpg" />',
} satisfies ComponentMeta
