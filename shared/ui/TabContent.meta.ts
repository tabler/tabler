import type { ComponentMeta } from '../lib/component-meta'

export const tabContentMeta = {
  component: 'TabContent',
  whenNotToUse: [],
  aliases: ['tab panels'],
  replaces: ['.tab-content'],
  example: '<TabContent><TabPane id="pane-details" active>Paid on June 2.</TabPane></TabContent>',
} satisfies ComponentMeta
