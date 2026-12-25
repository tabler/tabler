<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import Button from './Button.vue'
import type { ButtonProps } from './Button.vue'
import { useDropdown } from './dropdown'
import { useListeners } from './use-listeners'
import { usePlugin } from './use-plugin'

export interface DropdownToggleProps extends /* @vue-ignore */ Omit<ButtonProps, 'href'> {
  /** an arrow at the end that says the button opens a menu */
  caret?: boolean
}

const { caret = true } = defineProps<DropdownToggleProps>()

const { open, setOpen } = useDropdown('DropdownToggle')
const button = useTemplateRef('button')
const element = computed(() => (button.value?.$el as HTMLButtonElement | undefined) ?? null)

usePlugin(
  element,
  () => undefined,
  (core, node) => core.Dropdown.getOrCreateInstance(node),
)

// The plugin opens and closes the menu. Vue follows it, so that a new `class` does not drop the `show` class.
useListeners(element, {
  'shown.bs.dropdown': () => setOpen(true),
  'hidden.bs.dropdown': () => setOpen(false),
})
</script>

<template>
  <!-- The props of Button are not declared here, so they fall through to it as attributes -->
  <Button ref="button" :class="[caret && 'dropdown-toggle', open && 'show']" data-bs-toggle="dropdown" :aria-expanded="open">
    <template v-if="$slots.default" #default><slot /></template>
  </Button>
</template>
