import type { Component, SvelteComponent } from 'svelte'

/** A component that puts `class` on its `<svg>`, such as the icons of `@tabler/icons-svelte`. */
/* eslint-disable @typescript-eslint/no-explicit-any -- icon sets type their other props in different ways */
export type IconComponent = Component<any> | (new (...args: any[]) => SvelteComponent<any>)
