import type { ComponentMeta } from '../../lib/component-meta'

export const selectGroupItemMeta = {
  component: 'SelectGroupItem',
  whenNotToUse: [
    {
      when: 'The tile shows only an icon and has no name',
      why: 'A screen reader announces a checkbox or a radio and does not say what it picks.',
      instead: '`ariaLabel="Sun"` on the SelectGroupItem',
    },
  ],
  aliases: ['option tile', 'radio card'],
  replaces: ['.form-selectgroup-item'],
  example: '<SelectGroupItem box name="delivery" value="courier" title="Courier" description="1-2 days" checked />',
} satisfies ComponentMeta
