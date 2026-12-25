<script setup lang="ts">
import { inject, onBeforeUnmount, onMounted } from 'vue'
import CloseButton from './CloseButton.vue'
import { modalKey } from './modal'

export interface ModalHeaderProps {
  /** names the modal for screen readers */
  title: string
}

defineProps<ModalHeaderProps>()

const context = inject(modalKey, null)
if (!context) throw new Error('<ModalHeader> has to be inside a <Modal>')
const { titleId, hasTitle } = context

onMounted(() => (hasTitle.value = true))
onBeforeUnmount(() => (hasTitle.value = false))
</script>

<template>
  <div class="modal-header">
    <h2 :id="titleId" class="modal-title">{{ title }}</h2>
    <CloseButton data-bs-dismiss="modal" />
  </div>
</template>
