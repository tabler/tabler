import type { ComponentMeta } from '../lib/component-meta'

export const bentoMeta = {
  component: 'Bento',
  whenNotToUse: [
    {
      when: 'a wrapper element around a card only to give it a tile size',
      why: 'The tiles are the direct children of the bento, and a card can take the size class itself.',
      instead: '`<Card class="bento-wide">`, also `bento-tall`, `bento-large` and `bento-full`',
    },
    {
      when: 'a collection of cards that all have the same size',
      why: 'A bento is for a few tiles of different sizes. Equal cards need no spans, and a row keeps them the same on every page.',
      instead: '`<div class="row row-cards">` with a `col-*` class on each column',
    },
  ],
  aliases: ['bento grid', 'bento box', 'tiles'],
  replaces: ['.bento'],
  example: '<Bento><Card class="bento-large"><CardBody>Revenue</CardBody></Card><Card><CardBody>Orders</CardBody></Card></Bento>',
} satisfies ComponentMeta
