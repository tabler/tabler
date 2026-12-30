import type { ComponentMeta } from '../lib/component-meta'

export const dialogTitleMeta = {
  component: 'DialogTitle',
  whenNotToUse: [],
  replaces: ['.dialog-title'],
  example: '<DialogTitle id="dialog-small-title">Are you sure?</DialogTitle>',
} satisfies ComponentMeta
