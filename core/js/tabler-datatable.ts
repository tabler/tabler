// The `Datatable` plugin as its own bundle, for a page that loads `tabler-core.js`
// instead of `tabler.js`. Load it after `tabler-core.js`: the UMD build adds
// `Datatable` to the `tabler` global.
import './src/datatable'

export { default as Datatable } from './src/datatable'
