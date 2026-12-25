import type { ComponentMeta } from '../lib/component-meta'

export const listGroupHeaderMeta = {
  component: 'ListGroupHeader',
  whenNotToUse: [],
  replaces: ['.list-group-header'],
  example: '<ListGroupHeader sticky>{row.header}</ListGroupHeader>',
} satisfies ComponentMeta
