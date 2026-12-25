import type { ComponentMeta } from '../lib/component-meta'

export const imageDiffMeta = {
  component: 'ImageDiff',
  whenNotToUse: [],
  aliases: ['before and after', 'image comparison'],
  replaces: ['.image-diff'],
  example: "<ImageDiff before={{ src: '/static/photos/city.jpg', alt: 'City lights, sharp' }} after={{ src: '/static/photos/city.jpg', alt: 'City lights, blurred' }} />",
  allowedClasses: ['rounded'],
} satisfies ComponentMeta
