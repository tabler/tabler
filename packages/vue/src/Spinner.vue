<script setup lang="ts">
import type { ThemeColor } from './colors'

export interface SpinnerProps {
  type?: 'border' | 'grow'
  color?: ThemeColor
  size?: 'sm'
  /** read by screen readers */
  label?: string
}

const { type = 'border', label = 'Loading' } = defineProps<SpinnerProps>()
</script>

<template>
  <div :class="[`spinner-${type}`, color && `text-${color}`, size && `spinner-${type}-${size}`]" role="status">
    <span class="visually-hidden">{{ label }}</span>
  </div>
</template>
