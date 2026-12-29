import { useState } from 'react'
import { App, type AppConfig } from '@tabler/react'
import { Page } from './Page'

export function Root() {
  const [config, setConfig] = useState<AppConfig>({
    lang: 'en',
    theme: { mode: 'auto', primary: 'blue', radius: 1 },
    labels: { close: 'Close', loading: 'Loading' },
  })

  return (
    <App config={config}>
      <Page onThemeChange={(theme) => setConfig({ ...config, theme: { ...config.theme, ...theme } })} />
    </App>
  )
}
