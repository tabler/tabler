// The `Banner` plugin as its own bundle, for a page that loads `tabler-core.js`
// instead of `tabler.js`. Load it after `tabler-core.js`: the UMD build adds
// `Banner` to the `tabler` global.
import './src/banner'

export { default as Banner } from './src/banner'
