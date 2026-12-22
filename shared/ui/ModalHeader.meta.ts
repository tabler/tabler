import type { ComponentMeta } from '../lib/component-meta'

export const modalHeaderMeta = {
  component: 'ModalHeader',
  whenNotToUse: [],
  replaces: ['.modal-header'],
  example: '<ModalHeader title="Add task" titleId="modal-add-task-title" />',
} satisfies ComponentMeta
