interface ConfirmModalProps {
  pregunta: string
  onConfirm: () => void
  onCancel: () => void
  confirmando?: boolean
}

export function ConfirmModal({ pregunta, onConfirm, onCancel, confirmando }: ConfirmModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-sm rounded-2xl border border-brand-border bg-brand-surface p-6 text-center">
        <p className="mb-6 text-brand-text">{pregunta}</p>
        <div className="flex justify-center gap-4">
          <button
            type="button"
            onClick={onConfirm}
            disabled={confirmando}
            className="rounded-lg bg-brand-primary px-6 py-2 font-medium text-brand-primary-contrast hover:bg-brand-primary-hover disabled:opacity-60"
          >
            {confirmando ? '…' : 'SÍ'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={confirmando}
            className="rounded-lg border border-brand-border px-6 py-2 font-medium hover:border-brand-primary disabled:opacity-60"
          >
            NO
          </button>
        </div>
      </div>
    </div>
  )
}
