import { defineConfig } from 'vitest/config'
import { playwright } from '@vitest/browser-playwright'
import { devices } from 'playwright'

// Chromium by default, as in CI. `TEST_BROWSER` runs the same specs in `firefox`,
// `webkit` or `webkit-mobile`, which is WebKit with the touch screen, viewport
// and user agent of an iPhone.
const target = process.env.TEST_BROWSER || 'chromium'
const mobile = target === 'webkit-mobile'
const browser = (mobile ? 'webkit' : target) as 'chromium' | 'firefox' | 'webkit'
const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices['iPhone 15']

export default defineConfig({
   test: {
      browser: {
         enabled: true,
         provider: playwright(mobile ? { contextOptions: { userAgent, deviceScaleFactor, isMobile, hasTouch } } : {}),
         headless: true,
         instances: [
            mobile ? { browser, name: target, viewport } : { browser },
         ],
      },
      include: ['js/tests/**/*.spec.ts'],
      globals: true,
      css: false,
      coverage: {
         provider: 'istanbul',
         include: ['js/src/**/*.ts'],
         exclude: ['**/*.d.ts'],
         reporter: ['text', 'html', 'lcov'],
         reportsDirectory: 'coverage',
         thresholds: {
            statements: 95,
            branches: 88,
            functions: 95,
            lines: 95,
         },
      },
   }
})
