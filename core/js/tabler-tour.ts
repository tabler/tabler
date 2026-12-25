// The `Tour` plugin as its own bundle, for a page that loads `tabler-core.js`
// instead of `tabler.js`. Load it after `tabler-core.js`: the UMD build adds
// `Tour` to the `tabler` global.
import './src/tour'

export { default as Tour } from './src/tour'
