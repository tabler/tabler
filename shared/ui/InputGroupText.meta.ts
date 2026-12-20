import type { ComponentMeta } from '../lib/component-meta'

export const inputGroupTextMeta = {
  component: 'InputGroupText',
  whenNotToUse: [],
  aliases: ['input prefix', 'input suffix'],
  replaces: ['.input-group-text'],
  example: '<InputGroup><InputGroupText><Icon name="brand-github" /></InputGroupText><Input aria-label="GitHub" /></InputGroup>',
} satisfies ComponentMeta
