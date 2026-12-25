<script setup lang="ts">
import { useLabels } from './app-context'

export interface CloseButtonProps {
  /** what the button does, read by screen readers; from the config of App when left out */
  label?: string
}

defineProps<CloseButtonProps>()
const labels = useLabels()
</script>

<template>
  <button type="button" class="btn-close" :aria-label="label ?? labels.close" />
</template>
