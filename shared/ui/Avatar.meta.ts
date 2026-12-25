import type { ComponentMeta } from '../lib/component-meta'

export const avatarMeta = {
  component: 'Avatar',
  whenNotToUse: [
    {
      when: '`class="rounded"` for a square avatar',
      why: 'The component has a prop for it, with the same 8px radius.',
      instead: '`shape="square"`',
    },
    {
      when: '`class="rounded-circle"`',
      why: 'An avatar is round by default.',
      instead: 'No class',
    },
  ],
  aliases: ['user picture', 'profile photo'],
  replaces: ['.avatar'],
  example: '<Avatar person={person} size="xs" class="me-2" />',
  allowedClasses: ['avatar-cover'],
} satisfies ComponentMeta
