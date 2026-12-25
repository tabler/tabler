import type { ComponentMeta } from '../lib/component-meta'

export const navSegmentedMeta = {
  component: 'NavSegmented',
  whenNotToUse: [],
  aliases: ['segmented control', 'toggle group'],
  example: "<NavSegmented items={['Daily', 'Weekly', 'Monthly', 'Quarterly', 'Yearly']} block={true} />",
} satisfies ComponentMeta
