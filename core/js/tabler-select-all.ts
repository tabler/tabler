// The `SelectAll` plugin as its own bundle, for a page that loads `tabler-core.js`
// instead of `tabler.js`. Load it after `tabler-core.js`: the UMD build adds
// `SelectAll` to the `tabler` global.
import './src/select-all'

export { default as SelectAll } from './src/select-all'
export type { SelectAllConfig, SelectAllConfigInput } from './src/select-all'
