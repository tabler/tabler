<script setup lang="ts">
import { provide, ref, useId, useTemplateRef, watch } from 'vue'
import { modalKey } from './modal'
import type { ModalEmits, ModalProps } from './modal'
import { useListeners } from './use-listeners'
import { usePlugin } from './use-plugin'

const props = defineProps<ModalProps>()
const emit = defineEmits<ModalEmits>()

const element = useTemplateRef<HTMLDialogElement>('element')
const titleId = useId()
const hasTitle = ref(false)
const shown = ref(false)
// The browser can close a `<dialog>` without the plugin: a `<form method="dialog">` or a direct `close()`
const browserCloses = ref(0)
let active = false
let closing = false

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
    // Vue keeps the class that the plugin adds, also when it renders during the animation
    shown.value = true
  },
  'shown.bs.modal': () => {
    if (!props.open) sync()
  },
  'hide.bs.modal': (event) => {
    // The user closes it: only the parent decides, by changing `open`
    if (props.open) {
      event.preventDefault()
      emit('update:open', false)
      return
    }
    closing = true
    shown.value = false
  },
  'hidden.bs.modal': () => {
    const asked = closing
    closing = false
    active = false
    if (asked) {
      sync()
      return
    }
    // Tell the parent. The watcher below runs after its answer, and opens the modal again when `open` stays true.
    shown.value = false
    emit('update:open', false)
    browserCloses.value++
  },
})

watch([() => props.open, browserCloses], sync, { flush: 'post' })
</script>

<template>
  <dialog ref="element" :class="['modal modal-blur fade', shown && 'show']" :aria-labelledby="hasTitle ? titleId : undefined">
    <div :class="['modal-dialog', size && `modal-${size}`, !top && 'modal-dialog-centered', scrollable && 'modal-dialog-scrollable']">
      <div class="modal-content">
        <div v-if="status" :class="`modal-status bg-${status}`" />
        <slot />
      </div>
    </div>
  </dialog>
</template>
