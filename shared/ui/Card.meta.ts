import type { ComponentMeta } from '../lib/component-meta'

export const cardMeta = {
  component: 'Card',
  whenNotToUse: [
    {
      when: '`class="h-100"` to give the cards in a row one height',
      why: 'It has to be repeated on every card, and one forgotten card breaks the row. The row can do it once for all of them.',
      instead: '`row-deck` on the row: `<div class="row row-deck row-cards">`',
    },
  ],
  aliases: ['panel', 'box', 'tile'],
  replaces: ['.card'],
  example: '<Card><CardHeader title="Base info" /><CardBody><DatagridDemo /></CardBody></Card>',
  allowedClasses: ['card-stacked', 'card-link', 'bg-pattern-*', 'timeline-event-card', 'shadow', 'cursor-*', 'overflow-hidden', 'bg-surface-*', 'placeholder-glow'],
  allowedStyles: ['height', 'width'],
} satisfies ComponentMeta
