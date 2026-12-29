<script setup lang="ts">
import { useApp } from '../src'

const { mode, resolvedMode, setMode } = useApp()
</script>

<template>
  <output>{{ mode }} {{ resolvedMode }}</output>
  <button @click="setMode('dark')">Dark</button>
</template>
