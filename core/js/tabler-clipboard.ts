// The `Clipboard` plugin as its own bundle, for a page that loads `tabler-core.js`
// instead of `tabler.js`. Load it after `tabler-core.js`: the UMD build adds
// `Clipboard` to the `tabler` global.
import './src/clipboard'

export { default as Clipboard } from './src/clipboard'
export type { ClipboardConfig, ClipboardConfigInput } from './src/clipboard'
