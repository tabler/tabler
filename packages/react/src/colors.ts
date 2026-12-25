/** The keys of `$theme-colors` in core; `tests/colors.spec.tsx` keeps the two the same. */
export const themeColors = ['primary', 'secondary', 'success', 'info', 'warning', 'danger', 'light', 'dark', 'muted', 'blue', 'azure', 'indigo', 'purple', 'pink', 'red', 'orange', 'yellow', 'lime', 'green', 'teal', 'cyan'] as const

export type ThemeColor = (typeof themeColors)[number]
