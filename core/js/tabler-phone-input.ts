// The `PhoneInput` plugin as its own bundle, for a page that loads `tabler-core.js`
// instead of `tabler.js`. Load it after `tabler-core.js`: the UMD build adds
// `PhoneInput` to the `tabler` global. Load it after `tabler-combobox.js`, which it needs.
import './src/phone-input'

export { default as PhoneInput } from './src/phone-input'
export type { PhoneInputConfig, PhoneInputConfigInput } from './src/phone-input'
