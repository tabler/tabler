import type { ComponentMeta } from '../lib/component-meta'

export const toastMeta = {
  component: 'Toast',
  whenNotToUse: [
    {
      when: 'Something went wrong',
      why: 'A toast disappears, and an error has to stay until it is fixed.',
      instead: '<Alert color="danger" title="…" />, or the error message of the field',
    },
    {
      when: 'The user has to answer, as with cookie consent',
      why: 'A toast is easy to miss and does not take focus.',
      instead: '<Banner>, or a dialog',
    },
  ],
  aliases: ['snackbar', 'notification'],
  replaces: ['.toast'],
  example: '<Toast toastId="archived" text="Invoice archived" action="Undo" href="#" />',
} satisfies ComponentMeta
