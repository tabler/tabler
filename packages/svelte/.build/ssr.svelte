<script>
  import { Button, Dropdown, DropdownItem, DropdownMenu, DropdownToggle, Modal, ModalBody, tooltip } from '../dist/src/index.js'
</script>

<Button color="primary" {@attach tooltip('Tip')}>Save</Button>
<Dropdown>
  <DropdownToggle>Actions</DropdownToggle>
  <DropdownMenu><DropdownItem>Edit</DropdownItem></DropdownMenu>
</Dropdown>
<Modal open><ModalBody>In the browser only</ModalBody></Modal>
