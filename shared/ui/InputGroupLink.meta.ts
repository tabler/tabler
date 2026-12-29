import type { ComponentMeta } from '../lib/component-meta'

export const inputGroupLinkMeta = {
  component: 'InputGroupLink',
  whenNotToUse: [],
  aliases: ['field button', 'inline action'],
  replaces: ['.input-group-link'],
  example: '<InputGroupText><InputGroupLink data-bs-toggle="password">Show</InputGroupLink></InputGroupText>',
} satisfies ComponentMeta
