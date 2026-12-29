// The rail ships as its own bundle, so pages without one do not carry it.
// Load it after `tabler.js`: the UMD build adds `Rail` to the `tabler` global.
import './src/rail'

export { default as Rail } from './src/rail'
