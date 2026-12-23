// The `PasswordToggle` plugin as its own bundle, for a page that loads `tabler-core.js`
// instead of `tabler.js`. Load it after `tabler-core.js`: the UMD build adds
// `PasswordToggle` to the `tabler` global.
import './src/password-toggle'

export { default as PasswordToggle } from './src/password-toggle'
export type { PasswordToggleConfig, PasswordToggleConfigInput } from './src/password-toggle'
