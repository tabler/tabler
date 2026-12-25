import { inject } from 'vue'
import type { InjectionKey, Ref } from 'vue'

export interface DropdownContext {
  open: Readonly<Ref<boolean>>
  setOpen: (open: boolean) => void
}

export const dropdownKey: InjectionKey<DropdownContext> = Symbol('tabler-dropdown')

export function useDropdown(component: string): DropdownContext {
  const context = inject(dropdownKey, null)
  if (!context) throw new Error(`<${component}> has to be inside a <Dropdown>`)
  return context
}
