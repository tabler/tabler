<script lang="ts" module>
  import type { ButtonProps } from './Button.svelte'

  export type DropdownToggleProps = Extract<ButtonProps, { href?: undefined }> & {
    /** an arrow at the end that says the button opens a menu */
    caret?: boolean
  }
</script>

<script lang="ts">
  import Button from './Button.svelte'
  import { useDropdown } from './dropdown-context'
  import { useListeners, usePlugin } from './use-plugin.svelte'

  let { caret = true, ref = $bindable(null), class: className, ...rest }: DropdownToggleProps = $props()

  const dropdown = useDropdown('DropdownToggle')

  usePlugin(
    () => ref,
    () => undefined,
    (core, node) => core.Dropdown.getOrCreateInstance(node),
  )

  // The plugin opens and closes the menu. Svelte follows it, so that a new `class` does not drop the `show` class.
  useListeners(() => ref, {
    'shown.bs.dropdown': () => dropdown.setOpen(true),
    'hidden.bs.dropdown': () => dropdown.setOpen(false),
  })
</script>

<Button {...rest} bind:ref class={[caret && 'dropdown-toggle', dropdown.open && 'show', className]} data-bs-toggle="dropdown" aria-expanded={dropdown.open} />
