<script setup lang="ts">
import { reactive } from 'vue'
import { App, type AppConfig } from '@tabler/vue'
import Page from './Page.vue'

const config = reactive<AppConfig>({
  lang: 'en',
  theme: { mode: 'auto', primary: 'blue', radius: 1 },
  labels: { close: 'Close', loading: 'Loading' },
})
</script>

<template>
  <App :config="config">
    <Page @theme-change="config.theme = { ...config.theme, ...$event }" />
  </App>
</template>
