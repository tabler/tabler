import type { ComponentMeta } from '../lib/component-meta'

export const badgeListMeta = {
  component: 'BadgeList',
  whenNotToUse: [],
  aliases: ['badge group'],
  replaces: ['.badge-list'],
  example: '<BadgeList>{colors.map(([key, val]) => <Badge color={key} text={val.title} light />)}</BadgeList>',
} satisfies ComponentMeta
