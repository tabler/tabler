// The `Sparkline` plugin as its own bundle, for a page that loads `tabler-core.js`
// instead of `tabler.js`. Load it after `tabler-core.js`: the UMD build adds
// `Sparkline` to the `tabler` global.
import './src/sparkline'

export { default as Sparkline } from './src/sparkline'
export type { SparklineConfig, SparklineConfigInput } from './src/sparkline'
