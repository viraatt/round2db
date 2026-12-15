const STATUS_STYLES = {
  available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  lent: 'bg-amber-50 text-amber-700 border-amber-200',
  returning: 'bg-slate-100 text-slate-700 border-slate-300'
};

const STATUS_LABELS = {
  available: 'Available',
  lent: 'Lent',
  returning: 'Returning'
};

// Render a color-coded status pill for an item.
export default function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.returning;
  const label = STATUS_LABELS[status] || status;

  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style}`}>
      {label}
    </span>
  );
}
