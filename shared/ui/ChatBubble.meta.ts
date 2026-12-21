import type { ComponentMeta } from '../lib/component-meta'

export const chatBubbleMeta = {
  component: 'ChatBubble',
  whenNotToUse: [],
  aliases: ['message', 'chat message'],
  replaces: ['.chat-bubble', '.chat-bubble-me', '.chat-bubble-title', '.chat-bubble-author', '.chat-bubble-date', '.chat-bubble-body'],
  example: '<ChatBubble author="Paweł Kuna" time="09:32" me><p>Hey, how is the release going?</p></ChatBubble>',
} satisfies ComponentMeta
