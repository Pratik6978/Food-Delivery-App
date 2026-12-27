import { useEffect } from 'react'

type ConfirmDialogProps = {
  title: string
  message: string
  confirmLabel: string
  closeLabel?: string
  busyLabel?: string
  busy?: boolean
  onConfirm: () => void
  onClose: () => void
}

export default function ConfirmDialog({
  title,
  message,
  confirmLabel,
  closeLabel = 'Keep order',
  busyLabel = 'Cancelling...',
  busy = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !busy) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [busy, onClose])

  return <div
    className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 px-4 py-6 backdrop-blur-sm"
    onMouseDown={event => {
      if (event.target === event.currentTarget && !busy) onClose()
    }}
  >
    <section
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-description"
      className="w-full max-w-md overflow-hidden rounded-3xl border border-white/70 bg-white shadow-[0_28px_90px_rgba(15,23,42,0.3)]"
    >
      <div className="p-6 sm:p-7">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-600">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-6 w-6">
              <path d="M12 8v4m0 4h.01M10.3 3.9 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3l-7.5-13.1a2 2 0 0 0-3.4 0Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <div className="pt-0.5">
            <h2 id="confirm-dialog-title" className="text-xl font-extrabold text-slate-900">{title}</h2>
            <p id="confirm-dialog-description" className="mt-2 text-sm leading-6 text-slate-600">{message}</p>
          </div>
        </div>
      </div>
      <div className="flex flex-col-reverse gap-3 border-t border-stone-100 bg-stone-50/80 px-6 py-4 sm:flex-row sm:justify-end sm:px-7">
        <button
          type="button"
          disabled={busy}
          onClick={onClose}
          className="btn-secondary w-full px-5 py-2.5 text-sm sm:w-auto"
        >
          {closeLabel}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onConfirm}
          className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-red-700 focus-visible:outline focus-visible:outline-4 focus-visible:outline-red-200 disabled:cursor-wait disabled:opacity-60 sm:w-auto"
        >
          {busy ? busyLabel : confirmLabel}
        </button>
      </div>
    </section>
  </div>
}
