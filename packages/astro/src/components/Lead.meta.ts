import type { ComponentMeta } from '../lib/component-meta'

export const leadMeta = {
  component: 'Lead',
  whenNotToUse: [
    {
      when: 'A description under a page or card title',
      why: 'Lead is the first paragraph of running text; a subtitle belongs to its title.',
      instead: '<CardSubtitle> or the `description` of the page',
    },
  ],
  aliases: ['intro', 'lede', 'standfirst'],
  replaces: ['.lead'],
  example: '<Lead>Good coffee is about consistency, not expensive gear.</Lead>',
} satisfies ComponentMeta
