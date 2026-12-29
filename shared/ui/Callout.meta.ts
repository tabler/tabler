import type { ComponentMeta } from '../lib/component-meta'

export const calloutMeta = {
  component: 'Callout',
  whenNotToUse: [
    {
      when: 'A message about the state of the page, such as an error or a success',
      why: 'An alert has a color for each state and can be dismissed; a callout is part of the text.',
      instead: '<Alert>',
    },
  ],
  aliases: ['tip', 'note', 'aside'],
  replaces: ['.callout'],
  example: '<Callout><p><strong>Tip.</strong> Keep a glossary of terms.</p></Callout>',
} satisfies ComponentMeta
