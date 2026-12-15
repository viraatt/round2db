const STATUS_STYLES = {
  available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  lent: 'bg-amber-50 text-amber-700 border-amber-200',
  returning: 'bg-slate-100 text-slate-700 border-slate-300',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  approved: 'bg-sky-50 text-sky-700 border-sky-200',
  declined: 'bg-rose-50 text-rose-700 border-rose-200',
  cancelled: 'bg-slate-100 text-slate-600 border-slate-300',
  picked_up: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  returned: 'bg-emerald-50 text-emerald-700 border-emerald-200'
};

const STATUS_LABELS = {
  available: 'Available',
  lent: 'Lent',
  returning: 'Returning',
  pending: 'Pending',
  approved: 'Approved',
  declined: 'Declined',
  cancelled: 'Cancelled',
  picked_up: 'Picked up',
  returned: 'Returned'
};

// Render a color-coded status pill for an item or borrow request.
export default function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.returning;
  const label = STATUS_LABELS[status] || status;

  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style}`}>
      {label}
    </span>
  );
}
