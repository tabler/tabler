// The `Lightbox` plugin as its own bundle, for a page that loads `tabler-core.js`
// instead of `tabler.js`. Load it after `tabler-core.js`: the UMD build adds
// `Lightbox` to the `tabler` global.
import './src/lightbox'

export { default as Lightbox } from './src/lightbox'
export type { LightboxConfig, LightboxConfigInput } from './src/lightbox'
