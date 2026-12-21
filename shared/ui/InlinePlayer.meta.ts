import type { ComponentMeta } from '../lib/component-meta'

export const inlinePlayerMeta = {
  component: 'InlinePlayer',
  whenNotToUse: [],
  aliases: ['video'],
  example: "<InlinePlayer id={provider.id} type={provider.type} embedId={provider['embed-id']} />",
} satisfies ComponentMeta
