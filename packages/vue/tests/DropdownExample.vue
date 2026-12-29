<script setup lang="ts">
import { Dropdown, DropdownItem, DropdownMenu, DropdownToggle } from '../src'

defineProps<{ menuClass?: string }>()
defineEmits<{ openChange: [open: boolean]; choose: [] }>()
</script>

<template>
  <Dropdown @open-change="$emit('openChange', $event)">
    <DropdownToggle color="primary">Actions</DropdownToggle>
    <DropdownMenu :class="menuClass">
      <DropdownItem @click="$emit('choose')">Edit</DropdownItem>
    </DropdownMenu>
  </Dropdown>
</template>
