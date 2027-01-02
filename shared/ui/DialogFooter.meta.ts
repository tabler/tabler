import type { ComponentMeta } from '../lib/component-meta'

export const dialogFooterMeta = {
  component: 'DialogFooter',
  whenNotToUse: [
    {
      when: 'Cancel right next to the main action',
      why: 'The two are easy to mix up, and every other dialog has Cancel on the left.',
      instead: '<Button text="Cancel" dismiss class="me-auto" /> before the main action',
    },
  ],
  replaces: ['.dialog-footer'],
  example: '<DialogFooter><Button text="Cancel" dismiss class="me-auto" /><Button text="Save changes" color="primary" dismiss /></DialogFooter>',
} satisfies ComponentMeta
