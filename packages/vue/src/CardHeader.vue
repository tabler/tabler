<script setup lang="ts">
import CardTitle from './CardTitle.vue'

export interface CardHeaderProps {
  title?: string
  /** heading level of the title */
  titleAs?: string
}

defineProps<CardHeaderProps>()
</script>

<template>
  <!-- The slot comes after the title, for example CardActions -->
  <div class="card-header">
    <CardTitle v-if="title !== undefined" :as="titleAs">{{ title }}</CardTitle>
    <slot />
  </div>
</template>
