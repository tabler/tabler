import type { ComponentMeta } from '../lib/component-meta'

export const listGroupMeta = {
  component: 'ListGroup',
  whenNotToUse: [],
  aliases: ['list'],
  replaces: ['.list-group'],
  example: '<ListGroup flush><ListGroupItem title={item.title} description={item.description} /></ListGroup>',
  allowedClasses: ['card-list-group', 'placeholder-glow'],
  allowedStyles: ['height', 'max-height'],
} satisfies ComponentMeta
