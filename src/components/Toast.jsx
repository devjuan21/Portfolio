import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

const AUTO_DISMISS_MS = 3500;
const EXIT_DURATION_MS = 260;

export function Toast({ toast, onDismiss }) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!toast) return undefined;

    setExiting(false);

    const exitTimer = window.setTimeout(() => {
      setExiting(true);
    }, AUTO_DISMISS_MS);

    const removeTimer = window.setTimeout(() => {
      onDismiss();
    }, AUTO_DISMISS_MS + EXIT_DURATION_MS);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(removeTimer);
    };
  }, [toast, onDismiss]);

  if (!toast) return null;

  const isError = toast.type === 'error';

  const handleManualDismiss = () => {
    setExiting(true);
    window.setTimeout(() => {
      onDismiss();
    }, EXIT_DURATION_MS);
  };

  return (
    <div className="toast-viewport">
      <div
        key={toast.id}
        className={exiting ? 'toast-item toast-item--exiting' : 'toast-item'}
        role={isError ? 'alert' : 'status'}
        aria-live={isError ? 'assertive' : 'polite'}
        aria-atomic="true"
      >
        <span
          className={isError ? 'toast-icon toast-icon--error' : 'toast-icon toast-icon--success'}
          aria-hidden="true"
        >
          {isError ? <AlertCircle size={17} /> : <CheckCircle2 size={17} />}
        </span>

        <p className="toast-message">{toast.message}</p>

        <button
          type="button"
          className="toast-close"
          onClick={handleManualDismiss}
          aria-label="Dismiss notification"
        >
          <X size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
