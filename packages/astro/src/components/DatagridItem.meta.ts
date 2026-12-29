import type { ComponentMeta } from '../lib/component-meta'

export const datagridItemMeta = {
  component: 'DatagridItem',
  whenNotToUse: [],
  replaces: ['.datagrid-item'],
  example: '<DatagridItem title={item.title} list>{item.value}</DatagridItem>',
} satisfies ComponentMeta
