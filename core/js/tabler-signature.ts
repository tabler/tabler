// The `Signature` plugin as its own bundle, for a page that loads `tabler-core.js`
// instead of `tabler.js`. Load it after `tabler-core.js`: the UMD build adds
// `Signature` to the `tabler` global.
import './src/signature'

export { default as Signature } from './src/signature'
