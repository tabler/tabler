import type { ComponentMeta } from '../lib/component-meta'

export const cardHeaderMeta = {
  component: 'CardHeader',
  whenNotToUse: [],
  replaces: ['.card-header'],
  example: '<CardHeader title="Requests by status code" />',
} satisfies ComponentMeta
