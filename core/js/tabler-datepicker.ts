// The date picker as its own bundle, for a page that loads `tabler-core.js`
// instead of `tabler.js`. Load it after `tabler-core.js`: the UMD build adds
// `Datepicker` to the `tabler` global.
import './src/datepicker'

export { default as Datepicker } from './src/datepicker'
export type { DatepickerConfig, DatepickerConfigInput } from './src/datepicker'
