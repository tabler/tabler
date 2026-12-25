<script setup lang="ts">
import { computed, onMounted, provide, shallowRef, watch } from 'vue'
import { appKey } from './app-context'
import { applyAttributes, initialMode, serializeAttributes, watchMode } from './config'
import type { AppConfig } from './config'
import { loadCore } from './use-plugin'

// Holds the configuration of the application. Use one, around everything else; it adds no element of its own.
export interface AppProps {
  config?: AppConfig
}

const props = withDefaults(defineProps<AppProps>(), { config: () => ({}) })

const defaultMode = computed(() => props.config.theme?.mode ?? 'auto')
const attributes = computed(() => serializeAttributes(props.config))
const state = shallowRef(initialMode(defaultMode.value))

// Both read `document`, so they start in the browser only
onMounted(() => {
  watch(attributes, (value, _, onCleanup) => onCleanup(applyAttributes(value)), { immediate: true })
  watch(defaultMode, (mode, _, onCleanup) => onCleanup(watchMode(mode, (next) => (state.value = next))), { immediate: true })
})

provide(appKey, {
  config: computed(() => props.config),
  mode: computed(() => state.value.mode),
  resolvedMode: computed(() => state.value.resolvedMode),
  setMode: (mode) => void loadCore().then((core) => core.setTheme(mode)),
})
</script>

<template>
  <slot />
</template>
