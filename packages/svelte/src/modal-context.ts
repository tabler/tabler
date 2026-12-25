import { getContext, setContext } from 'svelte'

export interface ModalContext {
  readonly titleId: string
  /** ModalHeader calls it, so that a modal without a header does not point at a missing title */
  setHasTitle(hasTitle: boolean): void
}

const key = Symbol('tabler-modal')

export const provideModal = (context: ModalContext) => setContext(key, context)

export function useModal(component: string): ModalContext {
  const context = getContext<ModalContext | undefined>(key)
  if (!context) throw new Error(`<${component}> has to be inside a <Modal>`)
  return context
}
