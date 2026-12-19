import type { ComponentMeta } from '../lib/component-meta'

export const toastContainerMeta = {
  component: 'ToastContainer',
  whenNotToUse: [],
  replaces: ['.toast-container'],
  example: '<ToastContainer><Toast toastId="saved" text="Settings saved" /></ToastContainer>',
} satisfies ComponentMeta
