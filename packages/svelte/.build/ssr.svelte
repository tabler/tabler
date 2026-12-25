<script>
  import { App, Button, CloseButton, Dropdown, DropdownItem, DropdownMenu, DropdownToggle, Modal, ModalBody, tooltip } from '../dist/src/index.js'
</script>

<App config={{ theme: { mode: 'dark' }, labels: { close: 'Zamknij' } }}><CloseButton /></App>
<Button color="primary" {@attach tooltip('Tip')}>Save</Button>
<Dropdown>
  <DropdownToggle>Actions</DropdownToggle>
  <DropdownMenu><DropdownItem>Edit</DropdownItem></DropdownMenu>
</Dropdown>
<Modal open><ModalBody>In the browser only</ModalBody></Modal>
