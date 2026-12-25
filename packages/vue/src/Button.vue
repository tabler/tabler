<script setup lang="ts">
import type { Component } from 'vue'
import type { ThemeColor } from './colors'

export interface ButtonProps {
  /** solid by default; the secondary colour is not for buttons, leave `color` out instead */
  color?: Exclude<ThemeColor, 'secondary'>
  variant?: 'outline' | 'ghost'
  size?: 'sm' | 'md' | 'lg' | 'xl'
  shape?: 'pill' | 'square'
  /** as wide as its container */
  block?: boolean
  /** a small, quiet icon button for card headers, toolbars and table rows */
  action?: boolean
  /** a spinner in place of the content */
  loading?: boolean
  disabled?: boolean
  /** an icon before the label; without a label the button is square and needs an `aria-label` */
  icon?: Component
  iconEnd?: Component
  /** closes the Modal the button sits in */
  dismiss?: boolean
  /** with it the button is a link */
  href?: string
}

defineProps<ButtonProps>()
</script>

<template>
  <component
    :is="href === undefined ? 'button' : 'a'"
    :type="href === undefined ? 'button' : undefined"
    :href="href"
    :class="[
      'btn',
      color ? `btn-${variant ? `${variant}-` : ''}${color}` : variant && `btn-${variant}`,
      size && size !== 'md' && `btn-${size}`,
      shape && `btn-${shape}`,
      action && 'btn-action',
      block && 'w-100',
      icon && !$slots.default && 'btn-icon',
      loading && 'btn-loading',
      href !== undefined && disabled && 'disabled',
    ]"
    :disabled="(href === undefined && disabled) || undefined"
    :aria-disabled="(href !== undefined && disabled) || undefined"
    :tabindex="href !== undefined && disabled ? -1 : undefined"
    :data-bs-dismiss="dismiss ? 'modal' : undefined"
  >
    <component :is="icon" v-if="icon" class="icon" />
    <slot />
    <component :is="iconEnd" v-if="iconEnd" class="icon icon-end" />
  </component>
</template>
