// The `RangeSlider` plugin as its own bundle, for a page that loads `tabler-core.js`
// instead of `tabler.js`. Load it after `tabler-core.js`: the UMD build adds
// `RangeSlider` to the `tabler` global.
import './src/range-slider'

export { default as RangeSlider } from './src/range-slider'
