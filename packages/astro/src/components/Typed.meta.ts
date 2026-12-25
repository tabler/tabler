import type { ComponentMeta } from '../lib/component-meta'

export const typedMeta = {
  component: 'Typed',
  whenNotToUse: [],
  aliases: ['typewriter', 'typing animation', 'typed.js'],
  example: '<Typed class="text-primary" strings={strings} startDelay={1000} loop />',
} satisfies ComponentMeta
