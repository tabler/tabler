<script lang="ts" module>
  import type { HTMLDialogAttributes } from 'svelte/elements'

  export interface ModalProps extends Omit<HTMLDialogAttributes, 'open'> {
    /** Use it with `bind:open`. To refuse a close, bind a getter and a setter: `bind:open={() => open, (next) => …}`. */
    open: boolean
    /** runs after the closing animation */
    onHidden?: () => void
    size?: 'sm' | 'lg' | 'xl' | 'fullscreen' | 'full-width'
    /** the coloured line at the top edge */
    status?: 'danger' | 'success'
    /** at the top of the window instead of in the middle */
    top?: boolean
    /** the body scrolls, the header and the footer stay in place */
    scrollable?: boolean
    /** `static`: a click on the backdrop does not close the modal */
    backdrop?: boolean | 'static'
    /** Escape closes the modal */
    keyboard?: boolean
  }
</script>

<script lang="ts">
  import ModalDialog from './ModalDialog.svelte'

  // Rendered at the end of `<body>` and only while it is open.
  let { open = $bindable(), onHidden, ...rest }: ModalProps = $props()

  // Stays true until the closing animation ends. It starts as false, so a server renders nothing.
  let rendered = $state(false)

  $effect(() => {
    if (open) rendered = true
  })
</script>

{#if rendered}
  <ModalDialog
    {...rest}
    bind:open
    onHidden={() => {
      rendered = false
      onHidden?.()
    }}
  />
{/if}
