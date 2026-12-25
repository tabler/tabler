<script lang="ts">
  import { App, CloseButton, Spinner } from '../src'
  import type { AppConfig } from '../src'
  import ModeExample from './ModeExample.svelte'

  let { config }: { config?: AppConfig } = $props()
</script>

<App {config}>
  <ModeExample />
  <CloseButton />
  <Spinner />
</App>
