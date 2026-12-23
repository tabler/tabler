// The `Player` plugin as its own bundle, for a page that loads `tabler-core.js`
// instead of `tabler.js`. Load it after `tabler-core.js`: the UMD build adds
// `Player` to the `tabler` global.
import './src/player'

export { default as Player } from './src/player'
export type { PlayerConfig, PlayerConfigInput } from './src/player'
