import { Comment, defineComponent, getCurrentInstance, onMounted, onUpdated, shallowRef } from 'vue'
import type { PropType, SlotsType, VNode } from 'vue'
import { usePlugin } from './use-plugin'

/** Takes one element or component that can be focused, such as a Button, and adds no element of its own. */
export const Tooltip = defineComponent({
  name: 'Tooltip',
  props: {
    /** plain text */
    content: { type: String, required: true },
    placement: { type: String as PropType<'auto' | 'top' | 'bottom' | 'left' | 'right'>, default: 'top' },
  },
  slots: Object as SlotsType<{ default: () => VNode[] }>,
  setup(props, { slots }) {
    const instance = getCurrentInstance()
    const element = shallowRef<HTMLElement | null>(null)

    const update = () => {
      const node: unknown = instance?.proxy?.$el
      element.value = node instanceof HTMLElement ? node : null
    }
    onMounted(update)
    onUpdated(update)

    usePlugin(
      element,
      () => ({ title: props.content, placement: props.placement }),
      (core, node, options) => core.Tooltip.getOrCreateInstance(node, options),
    )

    return () => slots.default?.().find((node) => node.type !== Comment)
  },
})
