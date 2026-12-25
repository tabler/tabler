<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements'

  export interface CardHeaderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
    title?: string
    /** heading level of the title */
    titleAs?: string
  }
</script>

<script lang="ts">
  import CardTitle from './CardTitle.svelte'

  let { title, titleAs, class: className, children, ...rest }: CardHeaderProps = $props()
</script>

<!-- The children come after the title, for example CardActions -->
<div {...rest} class={['card-header', className]}>
  {#if title !== undefined}<CardTitle as={titleAs}>{title}</CardTitle>{/if}
  {@render children?.()}
</div>
