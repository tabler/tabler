import type { ComponentMeta } from '../lib/component-meta'

export const chatBubblesMeta = {
  component: 'ChatBubbles',
  whenNotToUse: [],
  aliases: ['chat', 'conversation', 'messages'],
  replaces: ['.chat', '.chat-bubbles'],
  example: '<ChatBubbles><div class="row align-items-end">…<ChatBubble author="Paweł" time="10:15">Hi</ChatBubble></div></ChatBubbles>',
} satisfies ComponentMeta
