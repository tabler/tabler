import type { ComponentMeta } from '../lib/component-meta'

export const cardBodyMeta = {
  component: 'CardBody',
  whenNotToUse: [],
  replaces: ['.card-body'],
  example: '<CardBody><CardTitle>World map</CardTitle><MapVector mapId="world" legend /></CardBody>',
  allowedClasses: ['text-center', 'text-end', 'prose', 'placeholder-glow'],
} satisfies ComponentMeta
