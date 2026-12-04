import { useToasts } from '../../stores/toasts'

export function Toaster() {
  const { toasts, dismiss } = useToasts()
  return (
    <div aria-live="polite" className="fixed bottom-4 right-4 z-[100] flex flex-col items-end gap-2">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.tone === 'success' ? 'success' : t.tone === 'danger' ? 'danger' : ''}`}>
          <p className="flex-1 text-[12px] leading-snug">{t.message}</p>
          {t.action ? (
            <button
              type="button"
              className="mono shrink-0 border border-[rgb(243_239_230/0.45)] bg-transparent px-2.5 py-1 text-[9.5px] uppercase tracking-[0.1em] text-[#f3efe6] hover:bg-[#f3efe6] hover:text-[#181611]"
              onClick={async () => {
                await t.action!.run()
                dismiss(t.id)
              }}
            >
              {t.action.label}
            </button>
          ) : null}
          <span className="toast-bar" style={{ animationDuration: `${t.ms}ms` }} />
        </div>
      ))}
    </div>
  )
}
