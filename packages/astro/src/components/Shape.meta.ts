import type { ComponentMeta } from '../lib/component-meta'

export const shapeMeta = {
  component: 'Shape',
  whenNotToUse: [
    {
      when: 'A person, a logo or initials',
      why: 'Avatar has the image, the initials and the status of a person.',
      instead: '<Avatar>',
    },
  ],
  aliases: ['icon box', 'feature icon', 'icon tile'],
  replaces: ['.shape'],
  example: '<Shape icon="tools" size="md" color="green" />',
} satisfies ComponentMeta
