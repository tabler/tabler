<script setup lang="ts">
import type { ThemeColor } from './colors'

export interface BadgeProps {
  color?: ThemeColor
  /** a tinted background instead of a solid one */
  light?: boolean
  size?: 'sm' | 'lg'
  pill?: boolean
}

defineProps<BadgeProps>()
</script>

<template>
  <span :class="['badge', size && `badge-${size}`, color && (light ? `bg-${color}-lt` : `bg-${color} text-${color}-fg`), pill && 'badge-pill']"><slot /></span>
</template>
