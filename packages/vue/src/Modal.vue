<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import ModalDialog from './ModalDialog.vue'
import type { ModalEmits, ModalProps } from './modal'

// Rendered at the end of `<body>` and only while it is open.
defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<ModalProps>(), { backdrop: true, keyboard: true })
const emit = defineEmits<ModalEmits>()

// Stays true until the closing animation ends. It starts as false, so a server renders nothing.
const rendered = ref(false)

const render = () => {
  if (props.open) rendered.value = true
}
onMounted(render)
watch(() => props.open, render)

function onHidden() {
  rendered.value = false
  emit('hidden')
}
</script>

<template>
  <Teleport v-if="rendered" to="body">
    <ModalDialog v-bind="{ ...$attrs, ...props }" @update:open="emit('update:open', $event)" @hidden="onHidden"><slot /></ModalDialog>
  </Teleport>
</template>
