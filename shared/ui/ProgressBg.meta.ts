import type { ComponentMeta } from '../lib/component-meta'

export const progressBgMeta = {
  component: 'ProgressBg',
  whenNotToUse: [],
  aliases: ['bar with a label'],
  replaces: ['.progressbg'],
  example: '<ProgressBg value={75} text="Success" color="success" showValue />',
} satisfies ComponentMeta
