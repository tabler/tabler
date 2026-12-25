import { getContext, setContext } from 'svelte'

export interface DropdownContext {
  readonly open: boolean
  setOpen(open: boolean): void
}

const key = Symbol('tabler-dropdown')

export const provideDropdown = (context: DropdownContext) => setContext(key, context)

export function useDropdown(component: string): DropdownContext {
  const context = getContext<DropdownContext | undefined>(key)
  if (!context) throw new Error(`<${component}> has to be inside a <Dropdown>`)
  return context
}
