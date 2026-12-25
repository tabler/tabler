// The `Strength` plugin as its own bundle, for a page that loads `tabler-core.js`
// instead of `tabler.js`. Load it after `tabler-core.js`: the UMD build adds
// `Strength` to the `tabler` global.
import './src/strength'

export { default as Strength } from './src/strength'
export type { StrengthConfig, StrengthConfigInput } from './src/strength'
