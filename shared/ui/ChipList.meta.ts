import type { ComponentMeta } from '../lib/component-meta'

export const chipListMeta = {
  component: 'ChipList',
  whenNotToUse: [],
  aliases: ['tag list', 'chip group'],
  replaces: ['.chip-list'],
  example: '<ChipList>{topics.map((topic) => <Chip text={topic} />)}</ChipList>',
} satisfies ComponentMeta
