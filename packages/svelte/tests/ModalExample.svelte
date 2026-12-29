<script lang="ts">
  import { Button, Modal, ModalBody, ModalFooter, ModalHeader } from '../src'

  let { refuse, dialogClass, onChange, onHidden }: { refuse?: boolean; dialogClass?: string; onChange?: (open: boolean) => void; onHidden?: () => void } = $props()
  let open = $state(false)

  function setOpen(next: boolean) {
    onChange?.(next)
    if (!refuse) open = next
  }
</script>

<Button onclick={() => (open = true)}>Open</Button>
<Modal bind:open={() => open, setOpen} class={dialogClass} {onHidden}>
  <ModalHeader title="Delete user" />
  <ModalBody>Sure?</ModalBody>
  <ModalFooter>
    <Button dismiss>Cancel</Button>
    <Button onclick={() => (open = false)}>Delete</Button>
  </ModalFooter>
</Modal>
<p>After the modal</p>
