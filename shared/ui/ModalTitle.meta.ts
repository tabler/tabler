import type { ComponentMeta } from '../lib/component-meta'

export const modalTitleMeta = {
  component: 'ModalTitle',
  whenNotToUse: [],
  replaces: ['.modal-title'],
  example: '<ModalTitle id="modal-small-title">Are you sure?</ModalTitle>',
} satisfies ComponentMeta
