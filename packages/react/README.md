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

## App

`App` holds the configuration of the application in one place. Put one around everything else. It adds no element of its own.

```tsx
import '@tabler/core/dist/css/tabler.min.css'
import '@tabler/core/dist/css/tabler-themes.min.css'
import { App, type AppConfig } from '@tabler/react'

const config: AppConfig = {
  lang: 'pl',
  theme: { mode: 'auto', primary: 'teal', radius: 1.5 },
  labels: { close: 'Zamknij', loading: 'Ładowanie' },
}

createRoot(root).render(
  <App config={config}>
    <Page />
  </App>,
)
```

| Setting | What it does |
| --- | --- |
| `theme.mode` | `light`, `dark` or `auto`, which follows the system. It is the start value: the choice of the user is saved and wins. |
| `theme.primary`, `base`, `font`, `radius`, `density`, `borderWidth`, `shadow` | the theme settings of core; `themeOptions` lists the values |
| `lang`, `dir` | the language and the text direction of the page |
| `labels` | the text that components have built in, for translation |

- `App` writes the settings as attributes on `<html>`. A setting you leave out stays as the page has it. After a change of `config`, the page follows.
- All theme settings but `mode` need `tabler-themes.css`. With `dir: 'rtl'`, load the `.rtl.css` files of core.
- `useApp()` gives a component inside `App` the `config`, the `mode`, the `resolvedMode` on the screen, and `setMode()`.
- The choice of the color mode is saved under the same name as in core, so `data-bs-theme-value` toggles work too.
- A server cannot set the attributes of `<html>` from a component. To avoid a flash of the light theme there, load `@tabler/core/dist/js/tabler-theme.js` in the `<head>`.
- The other components work without `App` too.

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
