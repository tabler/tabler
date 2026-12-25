<script setup lang="ts">
import { useLabels } from './app-context'
import type { ThemeColor } from './colors'

export interface SpinnerProps {
  type?: 'border' | 'grow'
  color?: ThemeColor
  size?: 'sm'
  /** read by screen readers; from the config of App when left out */
  label?: string
}

const { type = 'border' } = defineProps<SpinnerProps>()
const labels = useLabels()
</script>

<template>
  <div :class="[`spinner-${type}`, color && `text-${color}`, size && `spinner-${type}-${size}`]" role="status">
    <span class="visually-hidden">{{ label ?? labels.loading }}</span>
  </div>
</template>
