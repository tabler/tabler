/// <reference types="astro/client" />

// Loaded via page libs (libs.json) as classic <script> globals, not npm packages —
// declared ambiently so `astro check` can resolve them in the demo init scripts.

/** typed.js, used by marketing/hero/Side.astro */
declare var Typed: new (selector: string, options: Record<string, unknown>) => unknown
