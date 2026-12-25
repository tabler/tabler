// The `CardFullscreen` plugin as its own bundle, for a page that loads `tabler-core.js`
// instead of `tabler.js`. Load it after `tabler-core.js`: the UMD build adds
// `CardFullscreen` to the `tabler` global.
import './src/card-fullscreen'

export { default as CardFullscreen } from './src/card-fullscreen'
