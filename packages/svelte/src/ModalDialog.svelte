<script lang="ts">
  import { untrack } from 'svelte'
  import type { ModalProps } from './Modal.svelte'
  import { provideModal } from './modal-context'
  import { useListeners, usePlugin } from './use-plugin.svelte'

  let { open = $bindable(), onHidden, size, status, top, scrollable, backdrop = true, keyboard = true, class: className, children, ...rest }: ModalProps = $props()

  const titleId = $props.id()
  let element = $state<HTMLDivElement>()
  let hasTitle = $state(false)
  let shown = $state(false)
  let active = false

  provideModal({
    titleId,
    setHasTitle(next) {
      hasTitle = next
    },
  })

  // A parent that renders again sends the same values; a derived value does not pass that on, so the plugin stays
  const backdropOption = $derived(backdrop)
  const keyboardOption = $derived(keyboard)

  const plugin = usePlugin(
    () => element,
    () => ({ backdrop: backdropOption, keyboard: keyboardOption }),
    (core, node, options) => core.Modal.getOrCreateInstance(node, options),
    () => {
      // A new plugin starts closed, also when it replaces one that was open
      active = false
      sync()
    },
  )

  // The plugin ignores a call while it animates, so this runs again when an animation ends
  function sync() {
    if (open) void plugin.current?.show()
    else if (active) void plugin.current?.hide()
    else onHidden?.()
  }

  useListeners(() => element, {
    'show.bs.modal': () => {
      active = true
    },
    'shown.bs.modal': () => {
      shown = true
      if (!open) sync()
    },
    'hide.bs.modal': (event) => {
      // The user closes it: only the owner of `open` decides
      if (open) {
        event.preventDefault()
        open = false
        return
      }
      shown = false
    },
    'hidden.bs.modal': () => {
      active = false
      sync()
    },
  })

  $effect(() => {
    void open
    untrack(sync)
  })

  // Svelte has no portal. It removes the holder on unmount, and the dialog, which is no longer in it, goes here.
  $effect(() => {
    const node = element
    if (!node) return
    document.body.append(node)
    return () => node.remove()
  })
</script>

<div hidden>
  <div aria-labelledby={hasTitle ? titleId : undefined} {...rest} bind:this={element} class={['modal modal-blur fade', shown && 'show', className]} tabindex="-1" role="dialog" aria-modal="true">
    <div class={['modal-dialog', size && `modal-${size}`, !top && 'modal-dialog-centered', scrollable && 'modal-dialog-scrollable']}>
      <div class="modal-content">
        {#if status}<div class={`modal-status bg-${status}`}></div>{/if}
        {@render children?.()}
      </div>
    </div>
  </div>
</div>
