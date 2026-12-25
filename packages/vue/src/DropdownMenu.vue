<script setup lang="ts">
import { useDropdown } from './dropdown'

export interface DropdownMenuProps {
  /** lines the menu up with the end edge of its toggle */
  align?: 'end'
  arrow?: boolean
}

defineProps<DropdownMenuProps>()

const { open } = useDropdown('DropdownMenu')
</script>

<template>
  <div :class="['dropdown-menu', align === 'end' && 'dropdown-menu-end', arrow && 'dropdown-menu-arrow', open && 'show']"><slot /></div>
</template>
