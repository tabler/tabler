import { createRawSnippet } from 'svelte'

/** Children for a component that a test renders without a template. */
export const text = (value: string) => createRawSnippet(() => ({ render: () => `<span>${value}</span>` }))
