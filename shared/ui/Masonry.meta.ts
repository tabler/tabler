import type { ComponentMeta } from '../lib/component-meta'

export const masonryMeta = {
  component: 'Masonry',
  whenNotToUse: [
    {
      when: 'the order of the items matters, as in a ranked list or a list of steps',
      why: 'browsers without grid lanes fill the first column, then the next, so the items do not read across',
      instead: '<div class="row row-cards"> with one column per item',
    },
  ],
  aliases: ['photo wall', 'waterfall layout', 'pinterest grid'],
  replaces: ['.masonry'],
  example: '<Masonry min="9rem"><MasonryItem><img src="/static/photos/cozy-reading-nook-with-armchair-and-bookshelf.jpg" class="img-fluid rounded d-block w-100" alt="Cozy reading nook" width="1280" height="853" /></MasonryItem></Masonry>',
} satisfies ComponentMeta
