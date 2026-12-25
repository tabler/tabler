import type { ComponentMeta } from '../lib/component-meta'

export const markerListItemMeta = {
  component: 'MarkerListItem',
  whenNotToUse: [
    {
      when: 'An entry with the icon and color of the list',
      why: 'A plain <li> already takes them from the MarkerList.',
      instead: '<li>',
    },
  ],
  aliases: ['list marker item'],
  example: '<MarkerListItem marker="x" color="red"><strong>The 3 out of 5 days pass</strong> is not valid</MarkerListItem>',
} satisfies ComponentMeta
