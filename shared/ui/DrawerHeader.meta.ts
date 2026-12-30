import type { ComponentMeta } from '../lib/component-meta'

export const drawerHeaderMeta = {
  component: 'DrawerHeader',
  whenNotToUse: [],
  example: '<DrawerHeader title={`${capitalize(direction)} drawer`} titleId={`${variant.id}${capitalize(direction)}Label`}>…</DrawerHeader>',
} satisfies ComponentMeta
