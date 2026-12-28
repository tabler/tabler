import type { ComponentMeta } from '../lib/component-meta'

export const progressDescriptionMeta = {
  component: 'ProgressDescription',
  whenNotToUse: [],
  replaces: ['.progress-header'],
  aliases: ['usage'],
  example: '<ProgressDescription label="Storage usage" description="2.4GB of 5GB" value={48} color="blue" />',
} satisfies ComponentMeta
