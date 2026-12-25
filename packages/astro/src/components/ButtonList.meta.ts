import type { ComponentMeta } from '../lib/component-meta'

export const buttonListMeta = {
  component: 'ButtonList',
  whenNotToUse: [
    {
      when: '`class="justify-content-center"`',
      why: 'The component has a prop for it.',
      instead: '`center`',
    },
  ],
  aliases: ['button row', 'actions'],
  replaces: ['.btn-list', '.btn-actions'],
  example: '<ButtonList><Button type="submit" text="Submit" color="primary" /><Button text="Cancel" /></ButtonList>',
} satisfies ComponentMeta
