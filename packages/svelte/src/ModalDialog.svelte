<script lang="ts">
  import { untrack } from 'svelte'
  import type { ModalProps } from './Modal.svelte'
  import { provideModal } from './modal-context'
  import { useListeners, usePlugin } from './use-plugin.svelte'

  let { open = $bindable(), onHidden, size, status, top, scrollable, backdrop = true, keyboard = true, class: className, children, ...rest }: ModalProps = $props()

  const titleId = $props.id()
  let element = $state<HTMLDialogElement>()
  let hasTitle = $state(false)
  let shown = $state(false)
  // The browser can close a `<dialog>` without the plugin: a `<form method="dialog">` or a direct `close()`
  let browserCloses = $state(0)
  let active = false
  let closing = false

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
      // Svelte keeps the class that the plugin adds, also when it renders during the animation
      shown = true
    },
    'shown.bs.modal': () => {
      if (!open) sync()
    },
    'hide.bs.modal': (event) => {
      // The user closes it: only the owner of `open` decides
      if (open) {
        event.preventDefault()
        open = false
        return
      }
      closing = true
      shown = false
    },
    'hidden.bs.modal': () => {
      const asked = closing
      closing = false
      active = false
      if (asked) {
        sync()
        return
      }
      // Tell the owner of `open`. The effect below runs after its answer, and opens the modal again when `open` stays true.
      shown = false
      open = false
      browserCloses++
    },
  })

  $effect(() => {
    void open
    void browserCloses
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
  <dialog aria-labelledby={hasTitle ? titleId : undefined} {...rest} bind:this={element} class={['modal modal-blur fade', shown && 'show', className]}>
    <div class={['modal-dialog', size && `modal-${size}`, !top && 'modal-dialog-centered', scrollable && 'modal-dialog-scrollable']}>
      <div class="modal-content">
        {#if status}<div class={`modal-status bg-${status}`}></div>{/if}
        {@render children?.()}
      </div>
    </div>
  </dialog>
</div>
