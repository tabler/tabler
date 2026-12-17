import type { ComponentMeta } from '../lib/component-meta'

export const offcanvasHeaderMeta = {
  component: 'OffcanvasHeader',
  whenNotToUse: [],
  example: '<OffcanvasHeader title={`${capitalize(direction)} offcanvas`} titleId={`${variant.id}${capitalize(direction)}Label`}>…</OffcanvasHeader>',
} satisfies ComponentMeta
