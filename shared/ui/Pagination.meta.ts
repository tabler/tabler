import type { ComponentMeta } from '../lib/component-meta'

export const paginationMeta = {
  component: 'Pagination',
  whenNotToUse: [
    {
      when: '`class="m-0"`',
      why: 'The pagination has no margin of its own.',
      instead: 'No class',
    },
  ],
  aliases: ['pager'],
  replaces: ['.pagination'],
  example: '<Pagination count={5} activeItem={3} class="ms-auto" />',
} satisfies ComponentMeta
