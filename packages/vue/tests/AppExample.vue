<script setup lang="ts">
import { App, CloseButton, Spinner } from '../src'
import type { AppConfig } from '../src'
import ModeExample from './ModeExample.vue'

defineProps<{ config?: AppConfig }>()
</script>

<template>
  <App :config="config">
    <ModeExample />
    <CloseButton />
    <Spinner />
  </App>
</template>
