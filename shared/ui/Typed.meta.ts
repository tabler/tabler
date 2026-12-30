import type { ComponentMeta } from '../lib/component-meta'

export const typedMeta = {
  component: 'Typed',
  whenNotToUse: [],
  aliases: ['typewriter', 'typing animation', 'typed.js'],
  example: '<span class="text-primary"><Typed strings={strings} startDelay={1000} loop /></span>',
} satisfies ComponentMeta
