// The `OtpInput` plugin as its own bundle, for a page that loads `tabler-core.js`
// instead of `tabler.js`. Load it after `tabler-core.js`: the UMD build adds
// `OtpInput` to the `tabler` global.
import './src/otp-input'

export { default as OtpInput } from './src/otp-input'
export type { OtpInputConfig, OtpInputConfigInput } from './src/otp-input'
