<script lang="ts">
  import { useApp } from '../src'

  const app = useApp()
</script>

<output>{app.mode} {app.resolvedMode}</output>
<button onclick={() => app.setMode('dark')}>Dark</button>
