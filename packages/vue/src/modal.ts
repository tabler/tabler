import type { InjectionKey, Ref } from 'vue'

export interface ModalContext {
  titleId: string
  /** ModalHeader sets it, so that a modal without a header does not point at a missing title */
  hasTitle: Ref<boolean>
}

export const modalKey: InjectionKey<ModalContext> = Symbol('tabler-modal')

export interface ModalProps {
  /** use it with `v-model:open` */
  open: boolean
  size?: 'sm' | 'lg' | 'xl' | 'fullscreen' | 'full-width'
  /** the coloured line at the top edge */
  status?: 'danger' | 'success'
  /** at the top of the window instead of in the middle */
  top?: boolean
  /** the body scrolls, the header and the footer stay in place */
  scrollable?: boolean
  /** `static`: a click on the backdrop does not close the modal */
  backdrop?: boolean | 'static'
  /** Escape closes the modal */
  keyboard?: boolean
}

export interface ModalEmits {
  /** asks to close the modal: Escape, a click on the backdrop, a close button. It stays open until `open` changes. */
  'update:open': [open: boolean]
  /** after the closing animation */
  'hidden': []
}
