import type { ComponentMeta } from '../lib/component-meta'

export const inlinePlayerMeta = {
  component: 'InlinePlayer',
  whenNotToUse: [],
  aliases: ['video', 'audio', 'player', 'youtube', 'vimeo'],
  replaces: ['.player'],
  example: '<InlinePlayer id="video" src={video} poster={poster} title="Hover gallery" />',
} satisfies ComponentMeta
