# @tabler/svelte

Svelte components for Tabler. This is a **prototype**: the package is private, it is not on npm, and its API can change. It has the same components as `@tabler/react`.

```svelte
<script lang="ts">
  import '@tabler/core/dist/css/tabler.min.css'
  import { Button, Modal, ModalBody, ModalFooter, ModalHeader, tooltip } from '@tabler/svelte'

  let open = $state(false)
</script>

<Button color="danger" onclick={() => (open = true)} {@attach tooltip('Asks first')}>Delete</Button>
<Modal bind:open size="sm">
  <ModalHeader title="Delete user" />
  <ModalBody>This cannot be undone.</ModalBody>
  <ModalFooter>
    <Button dismiss>Cancel</Button>
  </ModalFooter>
</Modal>
```

## How it works

- **Styles** come from `@tabler/core`. A component only picks the class names.
- **Behavior** comes from the plugins of `@tabler/core`. `usePlugin` creates a plugin after mount and disposes it on unmount.
- **Server rendering** works, because core loads with a dynamic `import()` in the browser only. Core reads `document` on import, so do not import it at the top of a file that runs on a server.
- **State** has one owner. Use a Modal with `bind:open`. To refuse a close, bind a getter and a setter: `bind:open={() => open, (next) => { … }}`. A Dropdown is opened by its plugin, and Svelte follows.
- **Alert** does not use the plugin of core, which removes the element from the page behind Svelte's back.
- **Icons** are components you pass in, for example `icon={IconPlus}` from `@tabler/icons-svelte`.
- **Tooltip** is an attachment, `{@attach tooltip('Edit')}`, not a component.
- **Modal** moves its element to the end of `<body>` and leaves a hidden `<div>` in its place while it is open.

Svelte 5.29 or newer is required.

## Commands

Build core first: `pnpm --filter @tabler/core build`.

| Command | What it does |
| --- | --- |
| `pnpm --filter @tabler/svelte demo` | demo page on port 3032 |
| `pnpm --filter @tabler/svelte test` | tests in Chromium |
| `pnpm --filter @tabler/svelte build` | components and types in `dist/` |
| `pnpm --filter @tabler/svelte test:ssr` | renders the build without a `document` |
