// The `Sortable` plugin as its own bundle, for a page that loads `tabler-core.js`
// instead of `tabler.js`. Load it after `tabler-core.js`: the UMD build adds
// `Sortable` to the `tabler` global.
import './src/sortable'

export { default as Sortable } from './src/sortable'
