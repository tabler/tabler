// The `InputMask` plugin as its own bundle, for a page that loads `tabler-core.js`
// instead of `tabler.js`. Load it after `tabler-core.js`: the UMD build adds
// `InputMask` to the `tabler` global.
import './src/input-mask'

export { default as InputMask } from './src/input-mask'
export type { InputMaskConfig, InputMaskConfigInput } from './src/input-mask'
