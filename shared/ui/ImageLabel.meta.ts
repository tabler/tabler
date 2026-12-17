import type { ComponentMeta } from '../lib/component-meta'

export const imageLabelMeta = {
  component: 'ImageLabel',
  whenNotToUse: [],
  aliases: ['image badge', 'ribbon'],
  replaces: ['.img-label'],
  example: '<ImageLabel position="top-end"><Icon name="lock" /> Members</ImageLabel>',
} satisfies ComponentMeta
