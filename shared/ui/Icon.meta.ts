import type { ComponentMeta } from '../lib/component-meta'

export const iconMeta = {
  component: 'Icon',
  whenNotToUse: [
    {
      when: '`class="icon-inline"` for an icon in a line of text',
      why: 'The component has a prop for it.',
      instead: '`inline`',
    },
    {
      when: '`class="text-*"` to color the icon',
      why: 'The component has a prop for it, and it writes the same class.',
      instead: 'the same name in `color`, as `color="green"`',
    },
    {
      when: '`class="icon-sm"`, `icon-md` or `icon-lg`',
      why: 'The component has a prop for it.',
      instead: '`size="sm"`, `"md"` or `"lg"`',
    },
  ],
  aliases: ['svg', 'glyph'],
  example: '<Icon name="calendar" inline class="me-1" />',
  allowedClasses: ['dropdown-item-icon', 'dropdown-item-check', 'nav-link-icon', 'list-group-item-toggle', 'clipboard-label', 'clipboard-feedback', 'icon-end'],
} satisfies ComponentMeta
