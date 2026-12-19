import type { ComponentMeta } from '../lib/component-meta'

export const hoverGalleryMeta = {
  component: 'HoverGallery',
  whenNotToUse: [],
  aliases: ['product images'],
  replaces: ['.hover-gallery'],
  example: '<HoverGallery images={backpack} showIndicators class="card-img-top" />',
  allowedClasses: ['rounded', 'card-img-top'],
} satisfies ComponentMeta
