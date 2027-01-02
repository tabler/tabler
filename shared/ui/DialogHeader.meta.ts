import type { ComponentMeta } from '../lib/component-meta'

export const dialogHeaderMeta = {
  component: 'DialogHeader',
  whenNotToUse: [],
  replaces: ['.dialog-header'],
  example: '<DialogHeader title="Add task" titleId="dialog-add-task-title" />',
} satisfies ComponentMeta
