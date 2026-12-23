// The `SwitchIcon` plugin as its own bundle, for a page that loads `tabler-core.js`
// instead of `tabler.js`. Load it after `tabler-core.js`: the UMD build adds
// `SwitchIcon` to the `tabler` global.
import './src/switch-icon'

export { default as SwitchIcon } from './src/switch-icon'
