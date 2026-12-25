<script setup lang="ts">
export interface CloseButtonProps {
  /** what the button does, read by screen readers */
  label?: string
}

const { label = 'Close' } = defineProps<CloseButtonProps>()
</script>

<template>
  <button type="button" class="btn-close" :aria-label="label" />
</template>
