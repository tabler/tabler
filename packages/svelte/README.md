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

## App

`App` holds the configuration of the application in one place. Put one around everything else. It adds no element of its own.

```svelte
<script lang="ts">
  import '@tabler/core/dist/css/tabler.min.css'
  import '@tabler/core/dist/css/tabler-themes.min.css'
  import { App, type AppConfig } from '@tabler/svelte'

  const config: AppConfig = {
    lang: 'pl',
    theme: { mode: 'auto', primary: 'teal', radius: 1.5 },
    labels: { close: 'Zamknij', loading: 'Ładowanie' },
  }
</script>

<App {config}><Page /></App>
```

| Setting | What it does |
| --- | --- |
| `theme.mode` | `light`, `dark` or `auto`, which follows the system. It is the start value: the choice of the user is saved and wins. |
| `theme.primary`, `base`, `font`, `radius`, `density`, `borderWidth`, `shadow` | the theme settings of core; `themeOptions` lists the values |
| `lang`, `dir` | the language and the text direction of the page |
| `labels` | the text that components have built in, for translation |

- `App` writes the settings as attributes on `<html>`. A setting you leave out stays as the page has it. After a change of `config`, the page follows.
- All theme settings but `mode` need `tabler-themes.css`. With `dir: 'rtl'`, load the `.rtl.css` files of core.
- `useApp()` gives a component inside `App` an object with the `config`, the `mode`, the `resolvedMode` on the screen, and `setMode()`. Read the values from the object: a destructured value does not follow a change.
- The choice of the color mode is saved under the same name as in core, so `data-bs-theme-value` toggles work too.
- A server cannot set the attributes of `<html>` from a component. To avoid a flash of the light theme there, load `@tabler/core/dist/js/tabler-theme.js` in the `<head>`.
- The other components work without `App` too.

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
