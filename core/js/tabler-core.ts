// `tabler.js` without the plugins: the Bootstrap components, their Tabler
// defaults, the theme and `init()` / `dispose()`. A page loads it instead of
// `tabler.js` and adds the plugins it uses, each from its own bundle
// (`tabler-datepicker.js`).
//
// Nothing may leave this file once it has shipped: a page that loads
// `tabler-core.js` alone would lose it. A new plugin class gets its own bundle.
import './src/dropdown'
import './src/sidebar'
import './src/tooltip'
import './src/popover'
import './src/tab'
import './src/theme'
import './src/toast'

// Re-export everything from bootstrap.ts (single source of truth)
export * from './src/bootstrap'

export { init, dispose } from './src/init'
export { getTheme, setTheme } from './src/theme'
