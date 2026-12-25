<script setup lang="ts">
export interface CardTitleProps {
  /** `h2` by default, since a card sits under the `h1` of the page */
  as?: string
}

const { as = 'h2' } = defineProps<CardTitleProps>()
</script>

<template>
  <component :is="as" class="card-title"><slot /></component>
</template>
