import type { ComponentMeta } from '../lib/component-meta'

export const avatarListMeta = {
  component: 'AvatarList',
  whenNotToUse: [],
  aliases: ['avatar group'],
  replaces: ['.avatar-list'],
  example: '<AvatarList stacked={true} size={size}>{people5.map((person) => <Avatar person={person} />)}</AvatarList>',
} satisfies ComponentMeta
