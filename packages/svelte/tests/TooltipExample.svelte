<script lang="ts">
  import { Button, tooltip } from '../src'

  let { content }: { content: string } = $props()
</script>

<Button {@attach tooltip(content)}>Hover</Button>
