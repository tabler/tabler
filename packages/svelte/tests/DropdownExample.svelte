<script lang="ts">
  import { Dropdown, DropdownItem, DropdownMenu, DropdownToggle } from '../src'

  let { menuClass, onOpenChange, onChoose }: { menuClass?: string; onOpenChange?: (open: boolean) => void; onChoose?: () => void } = $props()
</script>

<Dropdown {onOpenChange}>
  <DropdownToggle color="primary">Actions</DropdownToggle>
  <DropdownMenu class={menuClass}>
    <DropdownItem onclick={onChoose}>Edit</DropdownItem>
  </DropdownMenu>
</Dropdown>
