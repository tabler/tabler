<script setup lang="ts">
import type { Component } from 'vue'
import type { ThemeColor } from './colors'

export interface AvatarProps {
  /** a photo; without it the avatar shows `icon` or its slot, such as initials */
  src?: string
  /** says who is in the photo; leave it out when the name is written next to the avatar */
  alt?: string
  icon?: Component
  size?: 'xxs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'
  shape?: 'rounded' | 'square'
  color?: ThemeColor
  /** the colour of the status dot */
  status?: ThemeColor
}

defineProps<AvatarProps>()
</script>

<template>
  <span :class="['avatar', size && `avatar-${size}`, shape && `avatar-${shape}`, color && `bg-${color}-lt`]" :style="src ? { backgroundImage: `url(${JSON.stringify(src)})` } : undefined" :role="alt ? 'img' : undefined" :aria-label="alt">
    <span v-if="status" :class="`badge bg-${status}`" />
    <template v-if="!src">
      <component :is="icon" v-if="icon" class="icon" />
      <slot v-else />
    </template>
  </span>
</template>
