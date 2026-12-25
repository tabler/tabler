// The `Colorpicker` plugin as its own bundle, for a page that loads `tabler-core.js`
// instead of `tabler.js`. Load it after `tabler-core.js`: the UMD build adds
// `Colorpicker` to the `tabler` global.
import './src/colorpicker'

export { default as Colorpicker } from './src/colorpicker'
export type { ColorpickerConfig, ColorpickerConfigInput } from './src/colorpicker'
