# @tabler/vue

Vue components for Tabler. This is a **prototype**: the package is private, it is not on npm, and its API can change. It has the same components as `@tabler/react`.

```vue
<script setup lang="ts">
import { ref } from 'vue'
import '@tabler/core/dist/css/tabler.min.css'
import { Button, Modal, ModalBody, ModalFooter, ModalHeader } from '@tabler/vue'

const open = ref(false)
</script>

<template>
  <Button color="danger" @click="open = true">Delete</Button>
  <Modal v-model:open="open" size="sm">
    <ModalHeader title="Delete user" />
    <ModalBody>This cannot be undone.</ModalBody>
    <ModalFooter>
      <Button dismiss>Cancel</Button>
    </ModalFooter>
  </Modal>
</template>
```

## How it works

- **Styles** come from `@tabler/core`. A component only picks the class names.
- **Behavior** comes from the plugins of `@tabler/core`. `usePlugin` creates a plugin after mount and disposes it on unmount.
- **Server rendering** works, because core loads with a dynamic `import()` in the browser only. Core reads `document` on import, so do not import it at the top of a file that runs on a server.
- **State** has one owner. A Modal is controlled: a close button asks through `update:open`, and the parent decides. A Dropdown is opened by its plugin, and Vue follows.
- **Alert** does not use the plugin of core, which removes the element from the page behind Vue's back.
- **Icons** are components you pass in, for example `:icon="IconPlus"` from `@tabler/icons-vue`.
- **Tooltip** wraps one element or component and adds no element of its own.

Vue 3.5 is required.

## Commands

Build core first: `pnpm --filter @tabler/core build`.

| Command | What it does |
| --- | --- |
| `pnpm --filter @tabler/vue demo` | demo page on port 3031 |
| `pnpm --filter @tabler/vue test` | tests in Chromium |
| `pnpm --filter @tabler/vue build` | ES module and types in `dist/` |
| `pnpm --filter @tabler/vue test:ssr` | renders the build without a `document` |
