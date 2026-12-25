// The `Combobox` plugin as its own bundle, for a page that loads `tabler-core.js`
// instead of `tabler.js`. Load it after `tabler-core.js`: the UMD build adds
// `Combobox` to the `tabler` global.
import './src/combobox'

export { default as Combobox } from './src/combobox'
export type { ComboboxConfig, ComboboxConfigInput } from './src/combobox'
