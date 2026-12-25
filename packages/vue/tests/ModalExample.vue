<script setup lang="ts">
import { ref } from 'vue'
import { Button, Modal, ModalBody, ModalFooter, ModalHeader } from '../src'

const props = defineProps<{ refuse?: boolean; dialogClass?: string }>()
const emit = defineEmits<{ change: [open: boolean]; hidden: [] }>()
const open = ref(false)

function onChange(next: boolean) {
  emit('change', next)
  if (!props.refuse) open.value = next
}
</script>

<template>
  <Button @click="open = true">Open</Button>
  <Modal :open="open" :class="dialogClass" @update:open="onChange" @hidden="emit('hidden')">
    <ModalHeader title="Delete user" />
    <ModalBody>Sure?</ModalBody>
    <ModalFooter>
      <Button dismiss>Cancel</Button>
      <Button @click="open = false">Delete</Button>
    </ModalFooter>
  </Modal>
</template>
