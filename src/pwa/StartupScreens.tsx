import type { SchemaCheck } from './schemaGuard'

/**
 * The two screens that can appear before the app itself renders (plan task A18).
 * Plain markup and inline styles: they must work when the app shell does not.
 */

const shell = { padding: 32, maxWidth: 560 } as const
const title = { fontSize: 18, fontWeight: 600 } as const

/** The browser holds data from a newer ASCEND than this page: the shell is stale. */
export function NewerDataScreen({ check }: { check: SchemaCheck }) {
  return (
    <div style={shell}>
      <h1 style={title}>Update ASCEND</h1>
      <p style={{ marginTop: 8 }}>
        The data in this browser was written by a newer version of ASCEND (schema {check.stored}) than this page (schema{' '}
        {check.app}). Reload to load the current version; nothing has been changed.
      </p>
      <p style={{ marginTop: 8, opacity: 0.75 }}>
        If this keeps happening, close every ASCEND tab and the installed app, then open it again. Your data is safe
        either way; a backup can be made from the newer version.
      </p>
      <button
        type="button"
        style={{ marginTop: 16, padding: '8px 14px', border: '1px solid currentColor', background: 'none' }}
        onClick={() => location.reload()}
      >
        Reload
      </button>
    </div>
  )
}

export function DatabaseErrorScreen({ error }: { error: unknown }) {
  return (
    <div style={shell}>
      <h1 style={title}>ASCEND could not open its database</h1>
      <p style={{ marginTop: 8 }}>
        This usually happens in private browsing or when storage is blocked. Use a normal window, allow site data, and
        reload.
      </p>
      <pre style={{ marginTop: 12, opacity: 0.7, whiteSpace: 'pre-wrap' }}>{String(error)}</pre>
    </div>
  )
}
