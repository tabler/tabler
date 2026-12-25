import type { ComponentMeta } from '../lib/component-meta'

export const masonryItemMeta = {
  component: 'MasonryItem',
  whenNotToUse: [],
  replaces: ['.masonry-item'],
  example: '<MasonryItem><Card><CardBody><CardTitle>Release notes</CardTitle></CardBody></Card></MasonryItem>',
  allowedClasses: ['bg-primary-lt', 'rounded'],
  allowedStyles: ['height'],
} satisfies ComponentMeta
