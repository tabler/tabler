<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements'
  import type { IconComponent } from './icon'

  export interface AlertProps extends Omit<HTMLAttributes<HTMLDivElement>, 'color' | 'title'> {
    color: 'success' | 'warning' | 'danger' | 'info'
    /** `important` is filled, `minor` has no border */
    variant?: 'important' | 'minor'
    title?: string
    icon?: IconComponent
    /** adds a close button */
    dismissible?: boolean
    /** runs once the alert is gone */
    onClosed?: () => void
  }
</script>

<script lang="ts">
  import CloseButton from './CloseButton.svelte'

  // Closes on its own: the Alert plugin of core removes the element from the page, which Svelte would not know about.
  let { color, variant, title, icon: Icon, dismissible, onClosed, class: className, children, ...rest }: AlertProps = $props()

  let element = $state<HTMLDivElement>()
  let phase = $state<'open' | 'closing' | 'closed'>('open')

  function finish() {
    phase = 'closed'
    onClosed?.()
  }

  function close() {
    // No transition to wait for, such as with reduced motion
    const animated =
      element &&
      getComputedStyle(element)
        .transitionDuration.split(',')
        .some((duration) => parseFloat(duration) > 0)
    if (animated) phase = 'closing'
    else finish()
  }

  function ontransitionend(event: TransitionEvent) {
    if (phase === 'closing' && event.target === element && event.propertyName === 'opacity') finish()
  }
</script>

{#if phase !== 'closed'}
  <div role="alert" {...rest} bind:this={element} class={['alert', variant && `alert-${variant}`, `alert-${color}`, dismissible && 'alert-dismissible fade', dismissible && phase === 'open' && 'show', className]} {ontransitionend}>
    {#if Icon}<div class="alert-icon"><Icon class="icon alert-icon" /></div>{/if}
    <div>
      {#if title !== undefined}<h3 class="alert-heading">{title}</h3>{/if}
      {#if children}<div class="alert-description">{@render children()}</div>{/if}
    </div>
    {#if dismissible}<CloseButton onclick={close} />{/if}
  </div>
{/if}
