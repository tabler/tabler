// The `Confetti` plugin as its own bundle, for a page that loads `tabler-core.js`
// instead of `tabler.js`. Load it after `tabler-core.js`: the UMD build adds
// `Confetti` to the `tabler` global.
import './src/confetti'

export { default as Confetti } from './src/confetti'
export type { ConfettiConfig, ConfettiConfigInput } from './src/confetti'
