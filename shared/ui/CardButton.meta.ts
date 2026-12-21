import type { ComponentMeta } from '../lib/component-meta'

export const cardButtonMeta = {
  component: 'CardButton',
  whenNotToUse: [
    {
      when: 'A button inside the card body or footer',
      why: 'CardButton fills the bottom edge of the card, with a top border and no button shape.',
      instead: '<Button>',
    },
  ],
  aliases: ['card footer link', 'card bottom button'],
  replaces: ['.card-btn'],
  example: '<CardButton href="#" text="View full profile" />',
} satisfies ComponentMeta
