<script setup lang="ts">
import type { ThemeColor } from './colors'

export interface CardProps {
  size?: 'sm' | 'md' | 'lg'
  borderless?: boolean
  /** a coloured stripe on one edge */
  status?: ThemeColor
  statusPosition?: 'top' | 'bottom' | 'start'
}

const { statusPosition = 'top' } = defineProps<CardProps>()
</script>

<template>
  <div :class="['card', size && `card-${size}`, borderless && 'card-borderless']">
    <div v-if="status" :class="`card-status-${statusPosition} bg-${status}`" />
    <slot />
  </div>
</template>
