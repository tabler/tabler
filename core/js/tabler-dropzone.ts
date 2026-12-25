// The `Dropzone` plugin as its own bundle, for a page that loads `tabler-core.js`
// instead of `tabler.js`. Load it after `tabler-core.js`: the UMD build adds
// `Dropzone` to the `tabler` global.
import './src/dropzone'

export { default as Dropzone } from './src/dropzone'
export type { DropzoneConfig, DropzoneConfigInput } from './src/dropzone'
