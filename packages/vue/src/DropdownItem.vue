<script setup lang="ts">
import type { Component } from 'vue'
import type { ThemeColor } from './colors'

export interface DropdownItemProps {
  icon?: Component
  /** `danger` for a destructive action */
  color?: ThemeColor
  /** the current choice or page */
  active?: boolean
  disabled?: boolean
  /** with it the item is a link */
  href?: string
}

defineProps<DropdownItemProps>()
</script>

<template>
  <component
    :is="href === undefined ? 'button' : 'a'"
    :type="href === undefined ? 'button' : undefined"
    :href="href"
    :class="['dropdown-item', active && 'active', disabled && 'disabled', color && `text-${color}`]"
    :aria-current="active || undefined"
    :disabled="(href === undefined && disabled) || undefined"
    :aria-disabled="(href !== undefined && disabled) || undefined"
    :tabindex="href !== undefined && disabled ? -1 : undefined"
  >
    <component :is="icon" v-if="icon" class="icon dropdown-item-icon" />
    <slot />
  </component>
</template>
