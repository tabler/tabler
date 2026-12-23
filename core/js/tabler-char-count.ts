// The `CharCount` plugin as its own bundle, for a page that loads `tabler-core.js`
// instead of `tabler.js`. Load it after `tabler-core.js`: the UMD build adds
// `CharCount` to the `tabler` global.
import './src/char-count'

export { default as CharCount } from './src/char-count'
export type { CharCountConfig, CharCountConfigInput } from './src/char-count'
