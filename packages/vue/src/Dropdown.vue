<script setup lang="ts">
import { provide, ref } from 'vue'
import { dropdownKey } from './dropdown'

// Holds a DropdownToggle and, right after it, a DropdownMenu.
export interface DropdownProps {
  /** where the menu opens; down when left out */
  direction?: 'up' | 'start' | 'end'
}

defineProps<DropdownProps>()
const emit = defineEmits<{ openChange: [open: boolean] }>()

const open = ref(false)

provide(dropdownKey, {
  open,
  setOpen(next) {
    open.value = next
    emit('openChange', next)
  },
})
</script>

<template>
  <div :class="direction ? `drop${direction}` : 'dropdown'"><slot /></div>
</template>
