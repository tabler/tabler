<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import type { Component } from 'vue'
import CloseButton from './CloseButton.vue'

// Closes on its own: the Alert plugin of core removes the element from the page, which Vue would not know about.
export interface AlertProps {
  color: 'success' | 'warning' | 'danger' | 'info'
  /** `important` is filled, `minor` has no border */
  variant?: 'important' | 'minor'
  title?: string
  icon?: Component
  /** adds a close button */
  dismissible?: boolean
}

defineProps<AlertProps>()
const emit = defineEmits<{
  /** once the alert is gone */
  closed: []
}>()

const element = useTemplateRef<HTMLDivElement>('element')
const state = ref<'open' | 'closing' | 'closed'>('open')

function finish() {
  state.value = 'closed'
  emit('closed')
}

function close() {
  // No transition to wait for, such as with reduced motion
  const animated =
    element.value &&
    getComputedStyle(element.value)
      .transitionDuration.split(',')
      .some((duration) => parseFloat(duration) > 0)
  if (animated) state.value = 'closing'
  else finish()
}

function onTransitionEnd(event: TransitionEvent) {
  if (state.value === 'closing' && event.propertyName === 'opacity') finish()
}
</script>

<template>
  <div v-if="state !== 'closed'" ref="element" role="alert" :class="['alert', variant && `alert-${variant}`, `alert-${color}`, dismissible && 'alert-dismissible fade', dismissible && state === 'open' && 'show']" @transitionend.self="onTransitionEnd">
    <div v-if="icon" class="alert-icon"><component :is="icon" class="icon alert-icon" /></div>
    <div>
      <h3 v-if="title !== undefined" class="alert-heading">{{ title }}</h3>
      <div v-if="$slots.default" class="alert-description"><slot /></div>
    </div>
    <CloseButton v-if="dismissible" @click="close" />
  </div>
</template>
