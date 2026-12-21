import type { ComponentMeta } from '../lib/component-meta'

export const hrTextMeta = {
  component: 'HrText',
  whenNotToUse: [],
  aliases: ['divider', 'separator'],
  replaces: ['.hr-text'],
  example: '<HrText text="or" />',
  allowedClasses: ['hr-text-spaceless'],
} satisfies ComponentMeta
