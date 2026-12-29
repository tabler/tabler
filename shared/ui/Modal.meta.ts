import type { ComponentMeta } from '../lib/component-meta'

export const modalMeta = {
  component: 'Modal',
  whenNotToUse: [],
  aliases: ['dialog', 'popup', 'lightbox'],
  replaces: ['.modal', '.modal-dialog', '.modal-content', '.modal-status'],
  example: '<Modal modalId="rename"><ModalHeader title="Rename project" titleId="modal-rename-title" /><ModalBody>…</ModalBody><ModalFooter>…</ModalFooter></Modal>',
} satisfies ComponentMeta
