import { themeColors } from './tokens'

// `dark` and `muted` have no theme class: `.theme-dark` was the dark mode switch of 1.x and
// `.theme-muted` is a modifier, as in Bootstrap 6.
const reserved: readonly string[] = ['dark', 'muted']

/** The colors that have a `.theme-{color}` class in core/scss/helpers/_theme-colors.scss */
export const themeClassColors: readonly string[] = themeColors.filter((color) => !reserved.includes(color))

/**
 * The class that gives a component its color: `theme-{color}` for a color with
 * a theme class, and the color class of the component (`{prefix}-{color}`) for
 * any other value, such as `dark`.
 */
export function colorClass(prefix: string, color: string | undefined): string | undefined {
  if (!color) return undefined
  return themeClassColors.includes(color) ? `theme-${color}` : `${prefix}-${color}`
}

/** `theme-{color} theme-subtle`: the soft tint of a color with its text color. A reserved name falls back to the neutral `secondary`. `white` is no theme color, so its tint comes from the utilities. */
export function themeSubtle(color: string): string {
  if (color === 'white') return 'bg-white bg-opacity-10 fg-white'
  return `theme-${reserved.includes(color) ? 'secondary' : color} theme-subtle`
}
