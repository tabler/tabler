import type { ComponentMeta } from '../lib/component-meta'

export const bannerMeta = {
  component: 'Banner',
  whenNotToUse: [],
  aliases: ['announcement'],
  replaces: ['.banner'],
  example: '<Banner align="start" showClose>Scheduled maintenance on Sunday, 2:00 to 4:00 UTC.</Banner>',
} satisfies ComponentMeta
