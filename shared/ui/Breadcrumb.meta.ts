import type { ComponentMeta } from '../lib/component-meta'

export const breadcrumbMeta = {
  component: 'Breadcrumb',
  whenNotToUse: [
    {
      when: '`class="breadcrumb-arrows"`',
      why: 'The component has a prop for it.',
      instead: '`separator="arrows"`',
    },
  ],
  aliases: ['path'],
  replaces: ['.breadcrumb', '.breadcrumb-item'],
  example: "<Breadcrumb pages={['Home', 'Library', 'Data']} separator=\"arrows\" />",
} satisfies ComponentMeta
