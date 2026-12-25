<script lang="ts">
  import { App, type AppConfig } from '@tabler/svelte'
  import Page from './Page.svelte'

  const config = $state<AppConfig>({
    lang: 'en',
    theme: { mode: 'auto', primary: 'blue', radius: 1 },
    labels: { close: 'Close', loading: 'Loading' },
  })
</script>

<App {config}>
  <Page onThemeChange={(theme) => (config.theme = { ...config.theme, ...theme })} />
</App>
