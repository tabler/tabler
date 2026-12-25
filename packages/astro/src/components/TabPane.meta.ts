import type { ComponentMeta } from '../lib/component-meta'

export const tabPaneMeta = {
  component: 'TabPane',
  whenNotToUse: [],
  aliases: ['tab panel'],
  replaces: ['.tab-pane'],
  example: '<TabPane id="pane-details" active>Paid on June 2.</TabPane>',
} satisfies ComponentMeta
