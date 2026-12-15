// Render a dismissible toast banner for error or success feedback.
export default function Toast({ toast, onDismiss }) {
  if (!toast || !toast.message) {
    return null;
  }

  const isError = toast.type === 'error';
  const colors = isError
    ? 'border-red-300 bg-red-50 text-red-800'
    : 'border-emerald-300 bg-emerald-50 text-emerald-800';

  return (
    <div
      className={`fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg ${colors}`}
      role="alert"
    >
      <span className="flex-1 font-medium">{toast.message}</span>
      <button
        aria-label="Dismiss message"
        className="rounded px-1.5 py-0.5 text-xs font-semibold opacity-75 hover:opacity-100"
        onClick={onDismiss}
        type="button"
      >
        Close
      </button>
    </div>
  );
}
