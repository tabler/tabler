// The `TimeAgo` plugin as its own bundle, for a page that loads `tabler-core.js`
// instead of `tabler.js`. Load it after `tabler-core.js`: the UMD build adds
// `TimeAgo` to the `tabler` global.
import './src/time-ago'

export { default as TimeAgo } from './src/time-ago'
