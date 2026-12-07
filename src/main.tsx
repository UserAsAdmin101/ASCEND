import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/index.css'
import { App } from './app/App'
import { bootstrap } from './database/bootstrap'
import { DatabaseErrorScreen, NewerDataScreen } from './pwa/StartupScreens'
import { readStoredSchemaVersion, schemaCheck } from './pwa/schemaGuard'
import { registerServiceWorker } from './pwa/serviceWorker'

const root = createRoot(document.getElementById('root')!)

/**
 * Plan task A18: a cached shell must not run against a database it is older
 * than. This is checked before the database is opened, because Dexie would
 * otherwise just refuse to open it.
 */
async function start() {
  const check = schemaCheck(await readStoredSchemaVersion().catch(() => null))
  if (check.newer) {
    root.render(<NewerDataScreen check={check} />)
    return
  }

  const { theme } = await bootstrap()
  document.documentElement.dataset.theme = theme
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
  void registerServiceWorker().catch(() => {
    // Registration is an enhancement: an install prompt is not worth an error screen.
  })
}

void start().catch((error: unknown) => {
  root.render(<DatabaseErrorScreen error={error} />)
})
