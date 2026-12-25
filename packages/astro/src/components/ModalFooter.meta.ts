import type { ComponentMeta } from '../lib/component-meta'

export const modalFooterMeta = {
  component: 'ModalFooter',
  whenNotToUse: [
    {
      when: 'Cancel right next to the main action',
      why: 'The two are easy to mix up, and every other modal has Cancel on the left.',
      instead: '<Button text="Cancel" dismiss class="me-auto" /> before the main action',
    },
  ],
  replaces: ['.modal-footer'],
  example: '<ModalFooter><Button text="Cancel" dismiss class="me-auto" /><Button text="Save changes" color="primary" dismiss /></ModalFooter>',
} satisfies ComponentMeta
