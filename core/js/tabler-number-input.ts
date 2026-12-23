// The `NumberInput` plugin as its own bundle, for a page that loads `tabler-core.js`
// instead of `tabler.js`. Load it after `tabler-core.js`: the UMD build adds
// `NumberInput` to the `tabler` global.
import './src/number-input'

export { default as NumberInput } from './src/number-input'
export type { NumberInputConfig, NumberInputConfigInput } from './src/number-input'
