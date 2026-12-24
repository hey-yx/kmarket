import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = '确认执行',
  danger = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}) {
  const [closing, setClosing] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setClosing(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleClose = () => {
    setClosing(true);
    window.setTimeout(() => {
      setClosing(false);
      onCancel();
    }, 150);
  };

  const handleConfirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
      handleClose();
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0d253d]/35 modal-backdrop"
      data-closing={closing ? 'true' : undefined}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div
        className="w-full max-w-sm rounded-xl bg-white p-5 modal-panel"
        data-closing={closing ? 'true' : undefined}
        style={{ boxShadow: 'var(--shadow-float)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="confirm-modal-title" className="text-[16px] font-semibold text-[var(--ink)] m-0">
          {title}
        </h3>
        <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--ink-mute)] m-0">{message}</p>
        <div className="mt-5 flex items-center justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={handleClose} disabled={busy}>
            取消
          </button>
          <button
            type="button"
            className="btn-primary"
            style={danger ? { background: 'var(--danger)' } : undefined}
            onClick={handleConfirm}
            disabled={busy}
          >
            {busy ? '处理中…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
