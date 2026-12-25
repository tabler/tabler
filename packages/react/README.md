# @tabler/react

React components for Tabler. This is a **prototype**: the package is private, it is not on npm, and its API can change.

```tsx
import '@tabler/core/dist/css/tabler.min.css'
import { Button, Modal, ModalBody, ModalFooter, ModalHeader } from '@tabler/react'

export function DeleteUser() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button color="danger" onClick={() => setOpen(true)}>
        Delete
      </Button>
      <Modal open={open} onOpenChange={setOpen} size="sm">
        <ModalHeader title="Delete user" />
        <ModalBody>This cannot be undone.</ModalBody>
        <ModalFooter>
          <Button dismiss>Cancel</Button>
        </ModalFooter>
      </Modal>
    </>
  )
}
```

## How it works

- **Styles** come from `@tabler/core`. A component only picks the class names, with the same prop names as `packages/astro/src/components/*.astro` where that fits React.
- **Behavior** comes from the plugins of `@tabler/core`. `usePlugin` creates a plugin after mount and disposes it before unmount.
- **Server rendering** works, because core loads with a dynamic `import()` in the browser only. Core reads `document` on import, so do not import it at the top of a file that runs on a server.
- **State** has one owner. A Modal is controlled: a close button asks through `onOpenChange`, and the parent decides. A Dropdown is opened by its plugin, and React follows.
- **Alert** does not use the plugin of core, which removes the element from the page behind React's back.
- **Icons** are elements you pass in, for example from `@tabler/icons-react`.

React 19 is required.

## Commands

Build core first: `pnpm --filter @tabler/core build`.

| Command | What it does |
| --- | --- |
| `pnpm --filter @tabler/react demo` | demo page on port 3030 |
| `pnpm --filter @tabler/react test` | tests in Chromium |
| `pnpm --filter @tabler/react build` | ES module and types in `dist/` |
| `pnpm --filter @tabler/react test:ssr` | renders the build without a `document` |
