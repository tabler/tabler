import type { ComponentMeta } from '../lib/component-meta'

export const datagridMeta = {
  component: 'Datagrid',
  whenNotToUse: [],
  aliases: ['description list', 'key-value list'],
  replaces: ['.datagrid'],
  example: '<Datagrid as="dl">{specifications.map((item) => <DatagridItem title={item.title} list>{item.value}</DatagridItem>)}</Datagrid>',
} satisfies ComponentMeta
