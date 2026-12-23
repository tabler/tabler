// The `Rating` plugin as its own bundle, for a page that loads `tabler-core.js`
// instead of `tabler.js`. Load it after `tabler-core.js`: the UMD build adds
// `Rating` to the `tabler` global.
import './src/rating'

export { default as Rating } from './src/rating'
