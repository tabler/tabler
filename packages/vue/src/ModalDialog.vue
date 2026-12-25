<script setup lang="ts">
import { provide, ref, useId, useTemplateRef, watch } from 'vue'
import { modalKey } from './modal'
import type { ModalEmits, ModalProps } from './modal'
import { useListeners } from './use-listeners'
import { usePlugin } from './use-plugin'

const props = defineProps<ModalProps>()
const emit = defineEmits<ModalEmits>()

const element = useTemplateRef<HTMLDivElement>('element')
const titleId = useId()
const hasTitle = ref(false)
const shown = ref(false)
let active = false

provide(modalKey, { titleId, hasTitle })

const plugin = usePlugin(
  element,
  () => ({ backdrop: props.backdrop, keyboard: props.keyboard }),
  (core, node, options) => core.Modal.getOrCreateInstance(node, options),
  () => {
    // A new plugin starts closed, also when it replaces one that was open
    active = false
    sync()
  },
)

// The plugin ignores a call while it animates, so this runs again when an animation ends
function sync() {
  if (props.open) void plugin.value?.show()
  else if (active) void plugin.value?.hide()
  else emit('hidden')
}

useListeners(element, {
  'show.bs.modal': () => {
    active = true
  },
  'shown.bs.modal': () => {
    shown.value = true
    if (!props.open) sync()
  },
  'hide.bs.modal': (event) => {
    // The user closes it: only the parent decides, by changing `open`
    if (props.open) {
      event.preventDefault()
      emit('update:open', false)
      return
    }
    shown.value = false
  },
  'hidden.bs.modal': () => {
    active = false
    sync()
  },
})

watch(() => props.open, sync, { flush: 'post' })
</script>

<template>
  <div ref="element" :class="['modal modal-blur fade', shown && 'show']" tabindex="-1" role="dialog" aria-modal="true" :aria-labelledby="hasTitle ? titleId : undefined">
    <div :class="['modal-dialog', size && `modal-${size}`, !top && 'modal-dialog-centered', scrollable && 'modal-dialog-scrollable']">
      <div class="modal-content">
        <div v-if="status" :class="`modal-status bg-${status}`" />
        <slot />
      </div>
    </div>
  </div>
</template>
