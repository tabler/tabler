// The `CountUp` plugin as its own bundle, for a page that loads `tabler-core.js`
// instead of `tabler.js`. Load it after `tabler-core.js`: the UMD build adds
// `CountUp` to the `tabler` global.
import './src/countup'

export { default as CountUp } from './src/countup'
export type { CountUpConfig, CountUpConfigInput } from './src/countup'
