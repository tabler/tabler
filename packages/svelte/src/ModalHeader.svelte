<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements'

  export interface ModalHeaderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
    /** names the modal for screen readers */
    title: string
  }
</script>

<script lang="ts">
  import CloseButton from './CloseButton.svelte'
  import { useModal } from './modal-context'

  let { title, class: className, ...rest }: ModalHeaderProps = $props()

  const modal = useModal('ModalHeader')

  $effect(() => {
    modal.setHasTitle(true)
    return () => modal.setHasTitle(false)
  })
</script>

<div {...rest} class={['modal-header', className]}>
  <h2 class="modal-title" id={modal.titleId}>{title}</h2>
  <CloseButton data-bs-dismiss="modal" />
</div>
