import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/index.css'
import { App } from './app/App'
import { bootstrap } from './database/bootstrap'

const root = createRoot(document.getElementById('root')!)

bootstrap()
  .then(({ theme }) => {
    document.documentElement.dataset.theme = theme
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
  })
  .catch((error: unknown) => {
    root.render(
      <div style={{ padding: 32, maxWidth: 560 }}>
        <h1 style={{ fontSize: 18, fontWeight: 600 }}>ASCEND could not open its database</h1>
        <p style={{ marginTop: 8 }}>
          This usually happens in private browsing or when storage is blocked. Use a normal window, allow site data, and
          reload.
        </p>
        <pre style={{ marginTop: 12, opacity: 0.7, whiteSpace: 'pre-wrap' }}>{String(error)}</pre>
      </div>,
    )
  })
